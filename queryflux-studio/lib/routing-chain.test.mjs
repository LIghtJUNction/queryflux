// Run with Node 22.18+ from queryflux-studio: node --test lib/routing-chain.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { chainItemsToRouters, routersToChainItems } from "./routing-chain.ts";

const groups = new Map([["engineering", 1], ["general", 2]]);

test("saving a tag rule keeps all exact and key-only matches in one step", () => {
  const routers = [{
    type: "tags",
    rules: [{ tags: { team: "eng", premium: null, label: "" }, targetGroupId: 1 }],
  }];
  const rows = routersToChainItems(routers, groups);
  assert.equal(rows.length, 1);
  assert.deepEqual(chainItemsToRouters(rows), routers);
});

test("independent rules for the same group stay separate when reordered and retargeted", () => {
  const first = { tags: { team: "eng", premium: null }, targetGroup: "engineering" };
  const second = { tags: { batch: null }, targetGroup: "engineering" };
  const rows = routersToChainItems([{ type: "tags", rules: [first, second] }], groups);
  assert.equal(rows.length, 2);
  assert.deepEqual(chainItemsToRouters([rows[1], { ...rows[0], targetGroupId: 2 }]), [
    { type: "tags", rules: [{ tags: second.tags, targetGroupId: 1 }] },
    { type: "tags", rules: [{ tags: first.tags, targetGroupId: 2 }] },
  ]);
});

test("legacy tag_rules keep their conjunction and clientTags stay key-only", () => {
  const tags = { team: "eng", env: "prod" };
  const rows = routersToChainItems([
    { type: "tags", tag_rules: [{ tags, target_group: "engineering" }] },
    { type: "clientTags", tag_to_group: { batch: "general" } },
  ], groups);
  assert.deepEqual(chainItemsToRouters(rows), [
    { type: "tags", rules: [{ tags, targetGroupId: 1 }] },
    { type: "tags", rules: [{ tags: { batch: null }, targetGroupId: 2 }] },
  ]);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  readDrafts,
  saveDraft,
  syncDrafts,
  discardDraft,
} from "../src/offlineDrafts.ts";
test("offline: scoped drafts, retry keys, retained conflicts and duplicate-free sync", async () => {
  const map = new Map(),
    storage = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const draft = {
    key: "stable-idempotency-key",
    action: "payment",
    payload: { method: "Tiền mặt", amount: 10000, date: "2026-11-27" },
    savedAt: "now",
  };
  saveDraft(storage, "a", "b", draft);
  saveDraft(storage, "a", "b", draft);
  assert.equal(readDrafts(storage, "a", "b").length, 1);
  assert.equal(readDrafts(storage, "other", "b").length, 0);
  assert.equal(readDrafts(storage, "a", "other").length, 0);
  assert.throws(() =>
    saveDraft(storage, "a", "b", { ...draft, action: "expense" }),
  );
  await assert.rejects(
    syncDrafts(storage, "a", "b", async () => {
      throw new Error("period locked");
    }),
  );
  assert.equal(readDrafts(storage, "a", "b").length, 1);
  await syncDrafts(storage, "a", "b", async (d) => assert.deepEqual(d, draft));
  assert.equal(readDrafts(storage, "a", "b").length, 0);
  saveDraft(storage, "a", "b", draft);
  discardDraft(storage, "a", "b", draft.key);
  assert.equal(readDrafts(storage, "a", "b").length, 0);
});

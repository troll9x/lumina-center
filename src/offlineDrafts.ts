type Draft = {
  key: string;
  action: string;
  payload: Record<string, any>;
  savedAt: string;
};
type StorageLike = Pick<Storage, "getItem" | "setItem">;
export const draftKey = (account: string, branch: string) =>
  `ttv-v3-offline:${account}:${branch}`;
export function readDrafts(
  storage: StorageLike,
  account: string,
  branch: string,
): Draft[] {
  try {
    const rows = JSON.parse(storage.getItem(draftKey(account, branch)) || "[]");
    return Array.isArray(rows)
      ? rows.filter((r) => r.key && r.action && r.payload)
      : [];
  } catch {
    return [];
  }
}
export function saveDraft(
  storage: StorageLike,
  account: string,
  branch: string,
  draft: Draft,
) {
  if (
    !(
      draft.action === "attendance" ||
      (draft.action === "payment" && draft.payload.method === "Tiền mặt")
    )
  )
    throw new Error("Chỉ lưu nháp điểm danh hoặc thu tiền mặt.");
  const rows = readDrafts(storage, account, branch);
  if (!rows.some((r) => r.key === draft.key)) rows.push(draft);
  storage.setItem(draftKey(account, branch), JSON.stringify(rows));
  return rows;
}
export function discardDraft(
  storage: StorageLike,
  account: string,
  branch: string,
  key: string,
) {
  const rows = readDrafts(storage, account, branch).filter(
    (r) => r.key !== key,
  );
  storage.setItem(draftKey(account, branch), JSON.stringify(rows));
  return rows;
}
export async function syncDrafts(
  storage: StorageLike,
  account: string,
  branch: string,
  send: (draft: Draft) => Promise<unknown>,
) {
  for (const draft of readDrafts(storage, account, branch)) {
    await send(draft);
    discardDraft(storage, account, branch, draft.key);
  }
}

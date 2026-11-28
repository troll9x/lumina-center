import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../server/database.mjs";
import { createBranch, execute, snapshot } from "../server/service.mjs";
const db = openDatabase(":memory:");
db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
  "render-owner",
  "render@demo.invalid",
  "Render owner",
  "unused-test-hash",
  new Date().toISOString(),
);
const branch = createBranch(db, {
  name: "Trung tâm Tri Thức Việt",
  legalForm: "Demo",
});
db.prepare("INSERT INTO grants VALUES(?,?,'owner',NULL,NULL)").run(
  "render-owner",
  branch,
);
db.prepare("UPDATE branches SET signer_account_id=? WHERE id=?").run(
  "render-owner",
  branch,
);
const actor = { account_id: "render-owner", role: "owner" };
execute(
  db,
  branch,
  actor,
  "loadPdfDemo",
  { password: "RenderTestOnly!2026" },
  randomUUID(),
);
execute(
  db,
  branch,
  actor,
  "prepareDistribution",
  { period: new Date().toISOString().slice(0, 7) },
  randomUUID(),
);
const data = snapshot(db, branch, actor),
  me = {
    id: actor.account_id,
    branches: [{ id: branch }],
    roles: { owner: "Người đứng tên" },
  };
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { ModuleData, ActionForm } = await vite.ssrLoadModule(
    "/src/manage/ServerApp.tsx",
  );
  const { PresentationPanels } = await vite.ssrLoadModule(
    "/src/manage/PresentationPanels.tsx",
  );
  const { forms } = await vite.ssrLoadModule("/src/manage/forms.ts");
  for (const view of [
    "finance",
    "organization",
    "staff",
    "students",
    "intelligence",
    "security",
  ]) {
    const html =
      renderToString(createElement(ModuleData, { view, data, search: "" })) +
      renderToString(
        createElement(PresentationPanels, {
          view,
          data,
          branch,
          busy: false,
          command: async () => {},
        }),
      );
    assert(html.length > 100);
    assert(!html.includes("[object Object]"));
    assert(!html.includes(">undefined<"));
    console.log("PASS v3 module render: " + view);
  }
  for (const spec of forms.filter((f) => data.permissions.includes(f.action))) {
    const html = renderToString(
      createElement(ActionForm, {
        spec,
        data,
        me,
        busy: false,
        onSubmit: async () => {},
        onCancel: () => {},
      }),
    );
    assert(html.includes("<form"));
    assert(html.includes(spec.title));
  }
  const { DemoGuide, DemoAccounts } = await vite.ssrLoadModule(
    "/src/manage/DemoGuide.tsx",
  );
  const guide = renderToString(
    createElement(DemoGuide, {
      step: 2,
      onStep: () => {},
      onView: () => {},
      view: "students",
    }),
  );
  assert(guide.includes("DEMO-BUOI-HOM-NAY"));
  assert(guide.includes("6. Báo cáo"));
  const compact = renderToString(
    createElement(ModuleData, {
      view: "students",
      data,
      search: "",
      compact: true,
    }),
  ).replace(/<!--.*?-->/g, "");
  assert(compact.includes("25 / 100"));
  assert(!compact.includes("Nhật ký tư vấn"));
  console.log("PASS ready demo guide, compact view and 25-row pagination");
  console.log(
    "PASS v3 forms render: " +
      forms.filter((f) => data.permissions.includes(f.action)).length,
  );
} finally {
  await vite.close();
  db.close();
}

import { test, expect, type Page } from "@playwright/test";
const open = (p: Page, name: string) =>
  p.locator(".dock").getByRole("button", { name, exact: true }).click();
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".primary")).toBeEnabled({ timeout: 5000 });
});
test("desktop", async ({ page }) => {
  await open(page, "CatTerminal");
  await page.getByLabel("コマンド").fill("chaos");
  await page.keyboard.press("Enter");
  await open(page, "Cluster");
  await expect(page.getByText("OOMKilled").first()).toBeVisible();
  await open(page, "GitCat");
  await page.getByText("LGTM", { exact: true }).click();
  await page.getByText(/マージして/).click();
  await open(page, "Browser");
  await expect(page.frameLocator("iframe").locator("#start")).toBeVisible();
});
test("sql", async ({ page }) => {
  await page.clock.install();
  await page.locator(".primary").click();
  await page.keyboard.type(await page.locator(".word").innerText());
  await page.clock.fastForward(31000);
  await open(page, "CatSQL");
  await page.getByText("SQL 実行").click();
  await expect(page.locator(".tool pre")).toContainText("attempts", {
    timeout: 12000,
  });
});
test("editor, AI and DC", async ({ page }) => {
  await open(page, "Code");
  await expect(page.locator(".monaco-editor").first()).toBeVisible();
  await page.getByText("適用", { exact: true }).click();
  await expect(page.getByText("適用しました")).toBeVisible();
  await open(page, "CatAI");
  await page.getByText("人事評価", { exact: true }).click();
  await expect(page.locator(".front pre")).toBeVisible();
  await open(page, "Data Center");
  await expect(page.locator(".front canvas")).toBeVisible();
});
test("link via local tabs", async ({ page, context }) => {
  const b = await context.newPage();
  await b.goto("/");
  for (const p of [page, b]) await open(p, "Link");
  await page.getByText("招待コードを作成").click();
  for (const [x, y] of [
    [page, b],
    [b, page],
  ]) {
    const code = await x.getByLabel("送信コード").inputValue({ timeout: 8000 });
    await y.getByLabel("受信コード").fill(code);
    await y.getByText("受信コードを適用").click();
  }
  await b.getByText("準備完了").click({ timeout: 10000 });
  await page.getByText("対戦開始").click();
  await expect(page.locator(".word")).toBeVisible();
  await expect(b.locator(".word")).toHaveText(
    await page.locator(".word").innerText(),
  );
  await page.keyboard.type(await page.locator(".word").innerText());
  await expect(b.locator(".match")).not.toContainText("相手 0 pt");
});
test("window controls, task progression, and leave persist", async ({
  page,
}) => {
  await open(page, "MeowJira");
  await page.getByText("完了", { exact: true }).first().click();
  await page.locator('.front [title="最小化"]').click();
  await open(page, "CatCalendar");
  await page.getByText(/有給で休む/).click();
  await page.locator('.front [title="最大化・復元"]').click();
  await expect(page.locator(".front")).toHaveClass(/full/);
  await page.locator('.front [title="閉じる"]').click();
  await page.reload();
  await expect(page.getByText(/有給 9日/)).toBeVisible();
  await open(page, "MeowJira");
  await expect(page.getByText("完了 1 件")).toBeVisible();
});

import { test, expect } from "@playwright/test";
test("daily round, persistence, replay and offline", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("デイリー", { exact: true }).click();
  await page.getByText(/ゲーム開始/).click();
  await page.keyboard.type("zzzz");
  await expect(page.locator(".danger")).toBeVisible();
  for (let i = 0; i < 10; i++)
    await page.keyboard.type((await page.locator(".word").innerText()).trim());
  await page.clock.fastForward(31000);
  await expect(page.locator("h1")).toHaveText("定時退社！");
  const score = await page.locator(".stats b").nth(1).innerText();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await page.getByText("戦績", { exact: true }).click();
  await page.getByText(/再生/).click();
  await page.clock.fastForward(31000);
  await expect(page.getByText(/リプレイ終了/)).toBeVisible();
  await expect(page.locator(".stats b").nth(1)).toHaveText(score);
});
test("mobile layout and touch", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await page.getByText(/ゲーム開始/).click();
  const letter = await page.locator(".word u").innerText();
  await page.locator(".touch").getByText(letter, { exact: true }).click();
  await expect(page.locator(".word span")).toHaveText(letter);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test("gamepad input and early exit award", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [
        {
          connected: true,
          buttons: Array.from({ length: 16 }, (_, i) => ({
            pressed: document.body?.dataset.button === String(i),
          })),
        },
      ],
    });
  });
  await page.goto("/");
  await expect(page.getByText(/ゲーム開始/)).toBeEnabled();
  await page.evaluate(() => (document.body.dataset.button = "0"));
  await expect(page.locator(".gamepad")).toBeVisible();
  await page.evaluate(() => (document.body.dataset.button = "15"));
  await expect(page.locator(".gamepad .chosen")).toHaveText("b");
  await page.evaluate(() => (document.body.dataset.button = "1"));
  await page.getByText("実績", { exact: true }).click();
  await expect(page.locator(".row.chosen")).toContainText("退職代行");
});
test("score card export", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText(/ゲーム開始/).click();
  await page.clock.fastForward(31000);
  const download = page.waitForEvent("download");
  await page.getByText("画像保存").click();
  expect((await download).suggestedFilename()).toBe("friday-deploy.png");
});

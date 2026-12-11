// Preview browser checks; each run uses an isolated journal with fictional records.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? "/usr/local/lib/node_modules/playwright");
const base = "http://localhost:5173";
const makeEntry = (day, word, map, favorite) => ({ id: `2026-11-${day}`, date: `2026-11-${day}`, word, map, favorite, x: 49, y: 51, body: `${word} 기록의 본문이에요.` });
const entries = [makeEntry("03", "호수", "first", true), makeEntry("02", "가을", "forest", true), makeEntry("01", "달빛", "first", false)];
const emptyId = "abcdef01".repeat(4);
const backup = {
  format: "the-lost-atlas", version: 1, exportedAt: "2026-11-04T00:00:00Z", design: {},
  journal: { firstDay: 20000, seed: 1, maps: [{ id: "first", name: "기록의 섬", note: "" }, { id: "forest", name: "기록의 숲", note: "" }, { id: emptyId, name: "빈 지도", note: "" }], entries },
  drafts: [["2026-11-05", { body: "옮길 원고", map: "first" }], ["2026-11-06", { body: "지도를 고를 원고", map: emptyId }]],
};
const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  for (const [mode, width, height] of [["desktop", 1240, 880], ["mobile", 388, 851]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mode === "mobile", hasTouch: mode === "mobile", reducedMotion: "reduce" });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await context.route("**/api/atlas/device", route => route.fulfill({ json: { connected: false, pinAvailable: false } }));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const go = (name) => page.getByRole("link", { name, exact: true }).click();
    const titles = () => page.locator(".records-list strong").allTextContents();
    async function restore(data) {
      await page.locator('input[name="backupFile"]').setInputFiles({ name: "fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
      await button("백업으로 복원").click();
      await page.getByRole("status").filter({ hasText: "디자인 설정을 복원했어요" }).waitFor();
    }
    await page.goto(`${base}/settings`);
    await page.getByRole("heading", { name: "전체 백업과 복원" }).waitFor();
    assert.ok(await page.evaluate(() => document.querySelector(".design-preview").nextElementSibling.classList.contains("backup-panel")));
    await restore(backup);
    await go("즐겨찾기");
    await page.locator(".records-list strong").first().waitFor();
    const sort = page.getByLabel("정렬 기준");
    assert.equal(await sort.inputValue(), "date");
    assert.deepEqual(await titles(), ["호수", "가을"]);
    assert.equal(await page.getByText(/깃발로 표시한 글/).count(), 0);
    await sort.selectOption("title");
    assert.deepEqual(await titles(), ["가을", "호수"]);
    await sort.selectOption("manual");
    await button("가을 (2026-11-02) 위로 이동").press("Enter");
    await page.getByRole("status").filter({ hasText: "1번째로 옮겼어요" }).waitFor();
    await page.reload();
    await page.locator(".records-list strong").first().waitFor();
    assert.equal(await sort.inputValue(), "manual");
    assert.deepEqual(await titles(), ["가을", "호수"]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.ATLAS_SHOTS) await page.screenshot({ path: `${process.env.ATLAS_SHOTS}/atlas-favorites-${mode}.png` });
    await page.locator(".records-list a").first().click();
    await button("다음 기록").click();
    await page.getByText(entries[0].body, { exact: true }).waitFor();

    await go("지도 보관함");
    await button("기록의 섬 지도 삭제").click();
    assert.ok(await button("글을 옮기고 지도 삭제").isDisabled());
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(await page.locator(".collection-paper").count(), 3);
    await button("기록의 섬 지도 삭제").click();
    await page.getByLabel("글을 옮길 지도").selectOption("forest");
    if (process.env.ATLAS_SHOTS) await page.screenshot({ path: `${process.env.ATLAS_SHOTS}/atlas-delete-map-${mode}.png` });
    await button("글을 옮기고 지도 삭제").click();
    await page.getByRole("status").filter({ hasText: "글 2편을 옮기고" }).waitFor();
    await button("빈 지도 지도 삭제").click();
    await page.getByRole("dialog").getByRole("button", { name: "지도 삭제", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.ok(await button("기록의 숲 지도 삭제").isDisabled());
    await go("기록 지도");
    await page.locator(".atlas-pin").first().waitFor();
    assert.equal(await page.locator(".atlas-pin").count(), 3);
    await page.getByRole("button", { name: "2026-11-03 호수 미리보기" }).click();
    await go("글 미리보기");
    await page.getByText(entries[0].body, { exact: true }).waitFor();

    await go("설정");
    const saved = page.waitForEvent("download");
    await button("전체 백업 다운로드").click();
    const snapshot = JSON.parse(await readFile(await (await saved).path(), "utf8"));
    assert.deepEqual(snapshot.journal.favoriteOrder, [entries[1].id, entries[0].id]);
    assert.deepEqual(snapshot.drafts.map(([, draft]) => draft), [{ body: "옮길 원고", map: "forest" }, { body: "지도를 고를 원고", map: "" }]);
    assert.deepEqual(snapshot.journal.entries.map(({ id, date, word, body, favorite }) => ({ id, date, word, body, favorite })), entries.map(({ map, x, y, ...entry }) => entry));
    assert.ok(snapshot.journal.entries.every(entry => entry.map === "forest"));
    await restore(snapshot);
    await go("즐겨찾기");
    await page.locator(".records-list strong").first().waitFor();
    assert.deepEqual(await titles(), ["가을", "호수"]);
    assert.deepEqual(errors, []);
    console.log(`PASS (${mode}): backup position, favorite filters and sorting, keyboard reorder and reload, book order, safe map deletion, draft preservation and backup round-trip`);
    await context.close();
  }
} finally { await browser.close(); }

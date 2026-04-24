import { expect, test } from "@playwright/test";
import { PNG } from "pngjs";

async function expectCanvasSignal(page) {
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(1200);

  const image = PNG.sync.read(await canvas.screenshot());
  let lit = 0;

  for (let index = 0; index < image.data.length; index += 64) {
    if (image.data[index] + image.data[index + 1] + image.data[index + 2] > 18) {
      lit += 1;
    }
  }

  expect(image.width * image.height).toBeGreaterThan(0);
  expect(lit).toBeGreaterThan(20);
}

async function expectNoHorizontalOverflow(page) {
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }));

  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.viewportWidth + 2);
}

async function zoomCanvasOut(page, steps = 8) {
  const canvas = page.locator("canvas").first();
  const box = await canvas.boundingBox();

  expect(box).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  for (let index = 0; index < steps; index += 1) {
    await page.mouse.wheel(0, 1100);
  }
}

async function orbitCanvas(page, deltaX = 260, deltaY = 90) {
  const canvas = page.locator("canvas").first();
  const box = await canvas.boundingBox();

  expect(box).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + deltaX, box.y + box.height / 2 + deltaY, { steps: 16 });
  await page.mouse.up();
}

test("galaxy view renders with compact controls and layer toggles", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Space Atlas")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Search catalog" })).toBeVisible();
  await expectCanvasSignal(page);

  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("checkbox", { name: "Gaia stars" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Solar orbits" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Other galaxies" })).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Render quality" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Solar orbits" }).uncheck();
  await expect(page.getByRole("checkbox", { name: "Solar orbits" })).not.toBeChecked();
  await expectNoHorizontalOverflow(page);
});

test("scientific tool controls are available without clutter", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("button", { name: "Reset view" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save view" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Coordinate grid" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Diagnostics" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Object scale" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Source confidence filter" })).toBeVisible();
  await expect(page.getByText("Guided tours")).toBeVisible();
  await page.getByRole("checkbox", { name: "Diagnostics" }).check();
  await expect(page.getByLabel("Rendering and data diagnostics")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("galaxy star fields stay visible while orbiting", async ({ page }) => {
  await page.goto("/");
  await expectCanvasSignal(page);
  await orbitCanvas(page);
  await expectCanvasSignal(page);
  await orbitCanvas(page, -320, -120);
  await expectCanvasSignal(page);
  await expectNoHorizontalOverflow(page);
});

test("named galaxies are searchable and source-labeled", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Search catalog" }).fill("Andromeda");
  await expect(page.getByRole("option", { name: /Andromeda Galaxy/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Andromeda Galaxy" })).toBeVisible();
  await expectCanvasSignal(page);
  await zoomCanvasOut(page, 10);
  await expectCanvasSignal(page);

  await page.getByRole("tab", { name: "Sources" }).click();
  await expect(page.getByText("Galaxy catalog")).toBeVisible();
  await expect(page.getByText("Data manifest")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("inspect view renders Earth with provenance drawer", async ({ page }) => {
  await page.goto("/?object=earth&view=inspect&panel=1");
  await expect(page.getByRole("heading", { name: "Earth" })).toBeVisible();
  await expectCanvasSignal(page);
  await zoomCanvasOut(page, 10);
  await expectCanvasSignal(page);

  await page.getByRole("tab", { name: "Sources" }).click();
  await expect(page.getByText("observed image").first()).toBeVisible();
  await expect(page.getByText("Live position")).toBeVisible();
  await expect(page.getByRole("link", { name: "NASA/JPL Horizons verification query" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("object navigation remounts scenes without blank canvas", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await expectCanvasSignal(page);

  await page.getByRole("combobox", { name: "Search catalog" }).fill("Earth");
  await expect(page.getByRole("option", { name: "Earth planet in Solar System" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Earth" })).toBeVisible();
  await expectCanvasSignal(page);

  await page.getByRole("combobox", { name: "Search catalog" }).fill("Mars");
  await expect(page.getByRole("option", { name: /Mars/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Mars" })).toBeVisible();
  await expectCanvasSignal(page);

  await page.getByRole("combobox", { name: "Search catalog" }).fill("Sun");
  await expect(page.getByRole("option", { name: /Sun/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Sun" })).toBeVisible();
  await expectCanvasSignal(page);

  await page.getByRole("button", { name: "Galaxy" }).click();
  await expectCanvasSignal(page);
  await expectNoHorizontalOverflow(page);
  expect(pageErrors).toEqual([]);
});

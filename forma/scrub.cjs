const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ headless: true, channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1100, height: 936 },
      offline: true,
    });
    await p.goto(require("url").pathToFileURL(__dirname + "/Forma.html").href);
    const bb = await p.locator("#age").boundingBox();
    const y = bb.y + bb.height / 2,
      x = bb.x + bb.width * 0.35;
    await p.waitForTimeout(650);
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(bb.x + bb.width * 0.81, y, { steps: 8 });
    await p.waitForTimeout(300);
    const age = await p.locator("output").innerText();
    assert(Number(age) > 65);
    await p.screenshot({ path: "scrub.jpg", quality: 95 });
    await p.mouse.up();
    await p.waitForTimeout(620);
    assert.equal(await p.locator("output").innerText(), age);
    await p.screenshot({ path: "released.jpg", quality: 95 });
    console.log("PASS: slider retained age", age);
  } finally {
    await b.close();
  }
})();

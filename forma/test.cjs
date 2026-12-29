const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1060, height: 840 },
      acceptDownloads: true,
    });
    p.on("pageerror", (e) => console.log(e));
    p.on("console", (m) => console.log(m.text().slice(0, 900)));
    await p.goto(require("url").pathToFileURL(__dirname + "/Forma.html").href);
    async function shot(id) {
      await p.waitForTimeout(550);
      await p.screenshot({ path: id + ".jpg", quality: 96 });
    }
    await shot("main");
    await p.mouse.move(612, 350);
    await p.mouse.wheel(0, -1280);
    await shot("close");
    await p.click("#reset");
    if (process.argv[2]) {
      await p.mouse.move(100, 400);
      await p.mouse.down();
      await p.mouse.move(262, 400);
      await p.mouse.up();
      await shot("side");
      await p.click("#reset");
      for (let age of [8, 85]) {
        await p.locator("#age").evaluate((el, v) => {
          el.value = v;
          el.oninput();
        }, age);
        await shot("age" + age);
      }
      await p.click("#reset");
      await p.click("#smile");
      await shot("smile");
      await p.mouse.move(648, 411);
      await p.mouse.down();
      await p.mouse.move(736, 361);
      await shot("pull");
      await p.mouse.up();
      await p.click("#water");
      await shot("splash");
      await p.click("#mesh");
      await shot("clay");
      await p.click("#mesh");
      await shot("wire");
      await p.click("#reset");
      await p.waitForTimeout(350);
      await p.click("#compare");
      await p.locator("#age").evaluate((el) => {
        el.value = 90;
        el.oninput();
      });
      await shot("compare");
      await p.mouse.move(530, 400);
      await p.mouse.down();
      await p.mouse.move(400, 400);
      await p.mouse.up();
      const download = p.waitForEvent("download");
      await p.click("#save");
      await (await download).saveAs("photo.png");
      await p.click("#reset");
      await p.click("#light");
      await shot("rim");
      await p.click("#reset");
      for (let v of [-100, 100]) {
        await p.locator("#temp").evaluate((el, v) => (el.value = v), v);
        await shot("temp" + v);
      }
      await p.click("#reset");
      await p.setViewportSize({ width: 390, height: 844 });
      await shot("mobile");
    }
  } finally {
    await b.close();
  }
})();

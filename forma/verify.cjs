// Headless offline tests. Run from the source directory after node build.cjs.
const { chromium } = require("playwright-core"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const url = require("url").pathToFileURL(__dirname + "/Forma.html").href;
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [],
    images = [];
  try {
    const p = await browser.newPage({
      viewport: { width: 1100, height: 936 },
      offline: true,
    });
    p.on("console", (m) => {
      if (
        m.type() === "error" ||
        /INVALID_OPERATION|Shader Error|CONTEXT_LOST/.test(m.text())
      )
        errors.push(m.text().slice(0, 220));
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
      window.time = 0;
      performance.now = () => window.time;
    });
    await p.goto(url);
    let run = async ({ frames = 1, click, age, heat } = {}) =>
      p.evaluate(
        ({ frames, click, age, heat }) => {
          if (click) document.getElementById(click).click();
          let slider = document.getElementById("age");
          if (age) {
            slider.value = age;
            slider.oninput();
          }
          if (heat !== undefined) document.getElementById("temp").value = heat;
          for (let j = 0; j < frames; j++) tick((window.time += 1000 / 24));
          return document.querySelector("output").textContent;
        },
        { frames, click, age, heat },
      );
    const grab = async (f) => {
      let info = await p.evaluate(() => {
        const src = document.querySelector("canvas"),
          c = document.createElement("canvas");
        c.width = 160;
        c.height = 120;
        const ctx = c.getContext("2d");
        ctx.drawImage(src, 0, 0, 160, 120);
        let a = ctx.getImageData(0, 0, 160, 120).data;
        let sum = 0,
          sum2 = 0,
          n = 0,
          h = 0;
        for (let i = 3; i < a.length; i += 4)
          if (a[i] > 128) {
            let v = a[i - 3];
            sum += v;
            sum2 += v * v;
            n++;
            h = (Math.imul(h, 31) + v) | 0;
          }
        return {
          coverage: n / 19200,
          sd: Math.sqrt(sum2 / n - (sum / n) ** 2),
          signature: h,
        };
      });
      assert(info.coverage > 0.074 && info.sd > 8, "invalid frame " + f);
      if (f) await p.screenshot({ path: f + ".jpg", quality: 97 });
      images.push({ ...info, shot: f });
    };
    await run({ frames: 3 });
    await grab("start");
    await run({ click: "reset" });
    for (let age = 8; age <= 90; age++) {
      assert.equal(await run({ age }), String(age));
      await grab(
        [8, 24, 36, 51, 72, 90].includes(age) ? "year" + age : undefined,
      );
      if (errors.length) throw Error(errors[0]);
    }
    assert.equal(new Set(images.slice(1).map((x) => x.signature)).size, 83);
    await run({ click: "reset" });
    await run({ frames: 3 });
    await p.mouse.dblclick(641, 415);
    await run();
    await grab("eye");
    await p.mouse.dblclick(641, 415);
    await run();
    await grab("return");
    for (let i = 0; i < 3; i++) {
      await run({ click: "light", frames: 2 });
      await grab("lighting" + i);
    }
    for (let i = 0; i < 3; i++) {
      await run({ click: "mesh", frames: 2 });
      await grab("structure" + i);
    }
    await run({ click: "water", frames: 9 });
    await grab("water");
    await run({ click: "reset" });
    for (let heat of [-100, 100]) {
      await run({ heat });
      await grab("thermal" + heat);
    }
    await run({ click: "reset" });
    await run({ click: "compare" });
    await run({ age: 90 });
    await grab("split");
    await run({ click: "reset" });
    let dl = p.waitForEvent("download");
    await run({ click: "save" });
    let out = await dl;
    await out.saveAs("export.png");
    assert(fs.statSync("export.png").size > 50000);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForFunction(
      () => document.querySelector("canvas").width === 390,
      undefined,
      { polling: 30, timeout: 8000 },
    );
    await run();
    await grab("portrait-mobile");
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(
      "PASS",
      images.length,
      "renders, ages 8–90, no external HTTP requests or WebGL errors",
    );
    fs.writeFileSync(
      "verification.json",
      JSON.stringify(
        { checkedAt: new Date(), chrome: browser.version(), errors, images },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
})();

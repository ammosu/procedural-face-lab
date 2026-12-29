// Record the production HTML at a deterministic 24 fps, including the actual UI.
const { chromium } = require("playwright-core"),
  fs = require("fs"),
  { spawn } = require("child_process"),
  { once } = require("events");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  let ff;
  try {
    let p = await browser.newPage({
        viewport: { width: 1080, height: 1200 },
        offline: true,
      }),
      fail = null;
    p.on("pageerror", (e) => (fail = e));
    p.on("console", (m) => {
      if (m.type() === "error") fail = Error(m.text());
    });
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
      window.time = 0;
      performance.now = () => window.time;
    });
    await p.goto(require("url").pathToFileURL(__dirname + "/Forma.html").href);
    ff = spawn(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-framerate",
        "24",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-c:v",
        "libx264",
        "-crf",
        "16",
        "-preset",
        "medium",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "Forma-II.mp4",
      ],
      { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(ff, "exit");
    for (let i = 0; i < 528; i++) {
      const ease = (x) =>
        0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
      if (i === 12) {
        await p.mouse.move(190, 482);
        await p.mouse.down();
      }
      if (i >= 12 && i < 82)
        await p.mouse.move(
          190 + 202 * ease((i - 12) / 34) - 156 * ease((i - 46) / 35),
          482 + 22 * Math.sin(((i - 12) * Math.PI) / 69),
        );
      if (i === 82) {
        await p.mouse.up();
        await p.mouse.move(655, 501);
      }
      if (i === 165) {
        await p.mouse.move(690, 599);
        await p.mouse.down();
      }
      if (i >= 165 && i <= 185)
        await p.mouse.move(
          690 + 118 * ease((i - 165) / 20),
          599 - 51 * ease((i - 165) / 20),
        );
      if (i === 190) await p.mouse.up();
      if (i === 212) await p.mouse.move(530, 598);
      await p.evaluate((i) => {
        window.time = (1000 * i) / 24;
        let click = (x) => document.getElementById(x).click(),
          age = (v) => {
            let s = document.getElementById("age");
            v = Math.round(v);
            if (+s.value !== v) {
              s.value = v;
              s.oninput();
            }
          };
        const ease = (x) =>
          0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
        const view = (j) => ease((j - 83) / 25) - ease((j - 130) / 26);
        if (i >= 83 && i <= 156)
          document
            .querySelector("canvas")
            .dispatchEvent(
              new WheelEvent("wheel", {
                deltaY: -1315 * (view(i) - view(i - 1)),
              }),
            );
        if (i === 208 || i === 242) click("smile");
        if (i === 250) click("water");
        if (i === 308) click("reset");
        if (i >= 309 && i <= 333) age(36 - 28 * ease((i - 309) / 24));
        if (i >= 346 && i <= 425) age(8 + 82 * ease((i - 346) / 79));
        if (i === 434) click("compare");
        if (i >= 435 && i <= 455) age(90 - 54 * ease((i - 435) / 20));
        if (i === 471) {
          click("compare");
          click("mesh");
        }
        if (i === 484) click("mesh");
        if (i === 498) {
          click("mesh");
          click("light");
        }
        tick(window.time);
      }, i);
      if (fail) throw fail;
      const bytes = await p.screenshot({ type: "jpeg", quality: 96 });
      if (!ff.stdin.write(bytes)) await once(ff.stdin, "drain");
      if (i % 96 === 0) console.log(i, "frames");
    }
    ff.stdin.end();
    if ((await done)[0]) throw Error("Video encoding failed");
    console.log("528 frames encoded.");
  } finally {
    if (ff && !ff.stdin.writableEnded) ff.stdin.end();
    await browser.close();
  }
})();

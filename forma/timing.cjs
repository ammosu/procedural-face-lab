const { chromium } = require("playwright-core"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 1100, height: 936 },
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 350));
    });
    await p.goto(require("url").pathToFileURL(__dirname + "/Forma.html").href);
    const info = await p.evaluate(async () => {
      const c = document.querySelector("canvas"),
        gl = c?.getContext("webgl2");
      if (!gl) return { webgl: false };
      const ext = gl.getExtension("WEBGL_debug_renderer_info"),
        renderer = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      let frame = () => new Promise((r) => requestAnimationFrame(r));
      let sync = () => {
        const rgba = new Uint8Array(4);
        gl.readPixels(
          c.width >> 1,
          c.height >> 1,
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          rgba,
        );
        if (!rgba[3]) throw Error("missing center");
      };
      await frame();
      await frame();
      sync();
      const stats = (times) => {
        times.sort((a, b) => a - b);
        return {
          samples: times.length,
          medianMs: times[Math.floor(times.length / 2)],
          p90Ms: times[Math.floor(times.length * 0.9)],
        };
      };
      const idle = [],
        change = [];
      for (let i = 0; i < 72; i++) {
        let t = performance.now();
        await frame();
        sync();
        idle.push(performance.now() - t);
      }
      for (let age of [8, 18, 25, 33, 36, 44, 48, 53, 60, 71, 75, 81, 86, 90]) {
        let t = performance.now();
        let slider = document.querySelector("#age");
        slider.value = age;
        slider.oninput();
        await frame();
        sync();
        change.push(performance.now() - t);
      }
      const scrubbing = [];
      let ageInput = document.getElementById("age");
      ageInput.dispatchEvent(new PointerEvent("pointerdown"));
      for (let age of [8, 18, 25, 33, 36, 44, 48, 53, 60, 71, 75, 81, 86, 90]) {
        let t = performance.now();
        ageInput.value = age;
        ageInput.oninput();
        await frame();
        sync();
        scrubbing.push(performance.now() - t);
      }
      window.dispatchEvent(new PointerEvent("pointerup"));
      await frame();
      sync();
      return {
        scrub: stats(scrubbing),
        webgl: true,
        renderer,
        idle: stats(idle),
        changeAge: stats(change),
      };
    });
    const data = { chrome: b.version(), errors, info };
    console.log(data);
    fs.writeFileSync("timing.json", JSON.stringify(data, null, 2));
  } finally {
    await b.close();
  }
})();

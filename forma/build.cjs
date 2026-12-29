const fs = require("fs");
const code = require("esbuild")
  .buildSync({
    entryPoints: ["portrait.js"],
    bundle: true,
    minify: true,
    write: false,
  })
  .outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = fs
  .readFileSync("index.html", "utf8")
  .replace(
    '<script src="forma.js"></script>',
    () => "<script>" + code + "</script>",
  );
fs.writeFileSync(
  "Forma.html",
  html + "\n<!-- " + fs.readFileSync("THREE-LICENSE.txt", "utf8") + " -->\n",
);

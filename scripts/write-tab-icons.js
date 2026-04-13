const fs = require("fs");
const path = require("path");
const b64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEgwJ/lWkdpwAAAABJRU5ErkJggg==";
const buf = Buffer.from(b64, "base64");
const dir = path.join(__dirname, "..", "miniprogram", "images", "tab");
fs.mkdirSync(dir, { recursive: true });
["gallery", "beasts", "shop"].forEach((name) => {
  fs.writeFileSync(path.join(dir, `${name}.png`), buf);
  fs.writeFileSync(path.join(dir, `${name}-active.png`), buf);
});
console.log("written", dir);

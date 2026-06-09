/** 扫码 / 小程序码进入对应神兽（petCards 三蛋：green / yellow / blue） */

const PET_EGG_KEYS = ["green", "yellow", "blue"];

const PET_EGG_LABELS = {
  green: "相柳",
  yellow: "冉遗鱼",
  blue: "大逸",
};

function normalizeEggKey(raw) {
  if (!raw) return "";
  const key = String(raw).trim();
  return PET_EGG_KEYS.includes(key) ? key : "";
}

function parseScene(scene) {
  if (!scene) return "";
  let s = String(scene);
  try {
    s = decodeURIComponent(s);
  } catch (e) {
    /* keep raw */
  }
  const direct = normalizeEggKey(s);
  if (direct) return direct;
  const m = /(?:^|&)eggKey=([^&]+)/.exec(s.replace(/^\?/, ""));
  return normalizeEggKey(m ? m[1] : "");
}

/** 页面 onLoad：query.eggKey 或 scene */
function parsePetEggFromOptions(options) {
  if (!options) return "";
  const q = options.query || {};
  const fromQuery = normalizeEggKey(q.eggKey);
  if (fromQuery) return fromQuery;
  return parseScene(options.scene);
}

/** App onLaunch / onShow：tab 页扫码时参数可能只出现在这里 */
function parsePetEggFromLaunch(options) {
  return parsePetEggFromOptions(options);
}

module.exports = {
  PET_EGG_KEYS,
  PET_EGG_LABELS,
  normalizeEggKey,
  parsePetEggFromOptions,
  parsePetEggFromLaunch,
};

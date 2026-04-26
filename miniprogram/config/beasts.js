/** 展示用元数据（与云函数 beastId 一致） */
const BEAST_LIST = [
  {
    id: "feifei",
    displayName: "朏朏",
    subtitle: "养之可以已忧",
    themeTint: "#3d6b5f",
    glyph: "朏",
  },
  {
    id: "taotie",
    displayName: "大逸",
    subtitle: "饕餮化形 · 贪味亦贪人间烟火",
    themeTint: "#c45c48",
    glyph: "饕",
  },
  {
    id: "dijiang",
    displayName: "帝江",
    subtitle: "混沌无面 · 好歌舞",
    themeTint: "#6b4f8f",
    glyph: "浑",
  },
  {
    id: "ranyiyu",
    displayName: "冉遗鱼",
    subtitle: "鱼身蛇首六足 · 与梦相邻",
    themeTint: "#2f4a6f",
    glyph: "冉",
  },
  {
    id: "xiangliu",
    displayName: "相柳",
    subtitle: "九首蛇相 · 水畔凶神",
    themeTint: "#1a4d3e",
    glyph: "柳",
  },
  {
    id: "shanhaidianjisi",
    displayName: "山海典籍司",
    subtitle: "熟读山海经全本 · 可考据可科普",
    themeTint: "#4a6781",
    glyph: "典",
  },
];

function getBeastById(id) {
  return BEAST_LIST.find((b) => b.id === id) || null;
}

module.exports = {
  BEAST_LIST,
  getBeastById,
};

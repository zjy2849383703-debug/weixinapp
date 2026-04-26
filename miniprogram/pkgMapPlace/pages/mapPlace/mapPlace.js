const PLACE = {
  cangbaodong: {
    title: "藏宝洞",
    imgSrc: "/pkgMapPlace/images/map/cangbaodong.png",
    introTitle: "藏宝洞藏",
    intro: [
      "天地宝藏，能量饰品。",
      "山海世界大量的金玉、矿产被开发，带到这里做成各种各样可以佩戴的饰品，为升维旅客和他们的伴修神兽提供能量加持。",
    ],
  },
  faqiguan: {
    title: "法器馆",
    imgSrc: "/pkgMapPlace/images/map/faqiguan.png",
    introTitle: "法器馆藏",
    intro: [
      "这里收藏着上古时期先祖使用的各种法器：拥有开辟之力的盘古创世开天斧，大弈的射日神弓，刑天的干和戚……",
      "不周山下的升维之士可以在此购买和定制自己的专属能量法器。",
    ],
  },
  shennongge: {
    title: "神农阁",
    imgSrc: "/pkgMapPlace/images/map/shennongge.png",
    introTitle: "神农阁藏",
    intro: [
      "灵植仙草，药食周边。",
      "所有山海世界生长的奇花异果，灵植药草，都可以在这里找到。神农后人掌管此处，为山下访客配制灵植药剂。",
      "如果你还不会使用和炼化这些灵植，你也可以选择由它们制作的饮品和食物、香囊等作为灵气补充。",
    ],
  },
};

Page({
  data: {
    title: "",
    imgSrc: "",
    introTitle: "",
    intro: [],
    scale: 1,
    x: 0,
    y: 0,
  },

  onLoad(options) {
    const key = (options && options.key) || "";
    const cfg = PLACE[key];
    if (!cfg) {
      wx.showToast({ title: "地点不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 1200);
      return;
    }
    this.setData({
      title: cfg.title,
      imgSrc: cfg.imgSrc,
      introTitle: cfg.introTitle || `${cfg.title}介绍`,
      intro: Array.isArray(cfg.intro) ? cfg.intro : [],
    });
  },

  onScale(e) {
    const s = e && e.detail ? Number(e.detail.scale) : 1;
    if (!Number.isFinite(s)) return;
    this.setData({ scale: s });
  },

  onMove(e) {
    if (!e || !e.detail) return;
    const { x, y } = e.detail;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      this.setData({ x, y });
    }
  },

  onBack() {
    wx.navigateBack();
  },
});


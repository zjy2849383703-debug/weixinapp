const { getMarketProductsByCategory } = require("../../config/marketProducts");

Page({
  data: {
    products: [],
    shortcuts: [
      { key: "dailyComic", text: "每日动漫" },
      { key: "highlight", text: "山海剧情" },
      { key: "dailyCheckin", text: "每日打卡" },
      { key: "petCards", text: "卡片解锁" },
    ],
  },

  onLoad() {
    this.refreshProducts();
  },

  refreshProducts() {
    const rawList = getMarketProductsByCategory("推荐");
    const products = rawList.map((item) => ({
      ...item,
      soldCount: Math.floor(Math.random() * 100) + 1,
    }));
    this.setData({
      products,
    });
  },

  onTapProduct(e) {
    const dataset =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset
        : {};
    const id = dataset.id || "";
    const sold = Number(dataset.sold);
    if (!id) return;
    const soldParam = Number.isFinite(sold) ? sold : 1;
    wx.navigateTo({
      url: `/pages/marketDetail/marketDetail?id=${encodeURIComponent(
        id
      )}&sold=${soldParam}`,
    });
  },

  onTapShortcut(e) {
    const key =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset.key
        : "";
    const routeMap = {
      dailyComic: "/pkgComic/pages/dailyComic/dailyComic",
      highlight: "/pkgHighlight/pages/highlight/highlight",
      dailyCheckin: "/pages/dailyCheckin/dailyCheckin",
      petCards: "/pkgCards/pages/petCardCollection/petCardCollection",
    };
    const url = routeMap[key];
    if (!url) return;
    wx.navigateTo({ url });
  },
});

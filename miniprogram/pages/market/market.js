const { getMarketProductsByCategory } = require("../../config/marketProducts");

Page({
  data: {
    products: [],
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
});

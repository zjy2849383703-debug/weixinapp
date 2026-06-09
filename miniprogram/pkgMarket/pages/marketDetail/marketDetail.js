const { getMarketProductById } = require("../../../config/marketProducts");

Page({
  data: {
    product: null,
  },

  onLoad(options) {
    const id = options && options.id ? decodeURIComponent(options.id) : "";
    const sold = Number(options && options.sold);
    const product = getMarketProductById(id);
    if (!product) {
      wx.showToast({ title: "商品不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 1000);
      return;
    }
    wx.setNavigationBarTitle({
      title: product.name,
    });
    const soldCount = Number.isFinite(sold) ? sold : Math.floor(Math.random() * 100) + 1;
    this.setData({
      product: {
        ...product,
        soldCount,
      },
    });
  },
});


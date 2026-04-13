const { PRODUCTS } = require("../../config/products");

Page({
  data: {
    list: [],
  },

  onLoad() {
    this.setData({ list: PRODUCTS });
  },

  onOpenDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({
      url: "/pages/shop/detail?id=" + encodeURIComponent(id),
    });
  },
});

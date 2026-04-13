const { getProductById } = require("../../config/products");

Page({
  data: {
    product: null,
    swiperImages: [],
  },

  onLoad(options) {
    const id = options && options.id ? decodeURIComponent(options.id) : "";
    const product = getProductById(id);
    if (!product) {
      wx.showToast({ title: "商品不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }
    wx.setNavigationBarTitle({ title: product.name });
    const p = Object.assign({}, product, {
      detailParagraphs: product.detailParagraphs || [],
      detailImages: product.detailImages || [],
    });
    const swiperImages = [];
    if (p.cover) {
      swiperImages.push(p.cover);
    }
    p.detailImages.forEach((u) => {
      if (u && swiperImages.indexOf(u) === -1) {
        swiperImages.push(u);
      }
    });
    this.setData({ product: p, swiperImages });
  },

  onPreviewDetail() {
    const urls = this.data.swiperImages;
    if (!urls || !urls.length) {
      wx.showToast({ title: "暂无详情图", icon: "none" });
      return;
    }
    wx.previewImage({ current: urls[0], urls });
  },
});

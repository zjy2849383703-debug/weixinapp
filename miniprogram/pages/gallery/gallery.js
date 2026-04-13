const { GALLERY_ITEMS } = require("../../config/gallery");

Page({
  data: {
    items: [],
  },

  onLoad() {
    this.setData({ items: GALLERY_ITEMS });
  },

  onPreview(e) {
    const index = Number(e.currentTarget.dataset.index);
    const item = this.data.items[index];
    if (!item || !item.image) {
      wx.showToast({
        title: "暂无图片，请在 config/gallery.js 配置",
        icon: "none",
      });
      return;
    }
    const urls = this.data.items.map((i) => i.image).filter(Boolean);
    wx.previewImage({
      current: item.image,
      urls: urls.length ? urls : [item.image],
    });
  },
});

const { getComicStoryById } = require("../../pkgComic/config/dailyComic");

Page({
  data: {
    title: "",
    panels: [],
  },

  onLoad(options) {
    const id = options && options.id ? String(options.id) : "";
    const story = getComicStoryById(id);
    if (!story) {
      wx.showToast({ title: "故事不存在", icon: "none" });
      return;
    }
    wx.setNavigationBarTitle({
      title: story.title,
    });
    this.setData({
      title: story.title,
      panels: story.panels || [],
    });
  },
});


Page({
  data: {
    stories: [],
  },

  onLoad() {
    const { getComicStories } = require("../../pkgComic/config/dailyComic");
    this.setData({ stories: getComicStories() });
  },

  onTapStory(e) {
    const id =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset.id
        : "";
    if (!id) return;
    wx.navigateTo({
      url: `/pkgComic/pages/dailyComicDetail/dailyComicDetail?id=${encodeURIComponent(
        id
      )}`,
    });
  },
});

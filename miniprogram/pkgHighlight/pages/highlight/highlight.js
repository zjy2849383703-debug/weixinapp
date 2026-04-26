const { HIGHLIGHT_VIDEOS } = require("../../config/highlightVideos");

Page({
  data: {
    videos: [],
    defaultCover: "/images/ui/knowledge-bg.jpg",
  },

  onLoad() {
    this.setData({
      videos: HIGHLIGHT_VIDEOS,
    });
  },

  onTapVideo(e) {
    const id = e && e.currentTarget ? e.currentTarget.dataset.id : "";
    if (!id) return;
    wx.navigateTo({
      url: `/pkgHighlight/pages/highlightPlayer/highlightPlayer?id=${encodeURIComponent(
        id
      )}`,
    });
  },
});

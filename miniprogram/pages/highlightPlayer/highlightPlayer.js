const { HIGHLIGHT_VIDEOS } = require("../../config/highlightVideos");

Page({
  data: {
    videoUrl: "",
    videoTitle: "",
    videoSubtitle: "",
  },

  onLoad(query) {
    const id = query && query.id ? String(query.id) : "";
    const video = HIGHLIGHT_VIDEOS.find((v) => v.id === id) || null;
    if (!video) {
      wx.showToast({ title: "未找到剧情", icon: "none" });
      return;
    }
    this.setData({
      videoUrl: video.url,
      videoTitle: video.title,
      videoSubtitle: video.subtitle,
    });
  },

  onVideoError(e) {
    const errMsg =
      e && e.detail && e.detail.errMsg ? String(e.detail.errMsg) : "unknown";
    wx.showToast({ title: "视频加载失败", icon: "none" });
    console.error("[highlightPlayer] video error", {
      url: this.data.videoUrl,
      errMsg,
    });
  },
});


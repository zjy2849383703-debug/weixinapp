Page({
  data: {
    scale: 1,
    x: 0,
    y: 0,
  },

  onScale(e) {
    const s = e && e.detail ? Number(e.detail.scale) : 1;
    if (!Number.isFinite(s)) return;
    this.setData({ scale: s });
  },

  onMove(e) {
    if (!e || !e.detail) return;
    const { x, y } = e.detail;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      this.setData({ x, y });
    }
  },

  onTapPlace(e) {
    const key = e && e.currentTarget ? e.currentTarget.dataset.key : "";
    if (!key) return;
    wx.navigateTo({
      url: `/pkgMapPlace/pages/mapPlace/mapPlace?key=${encodeURIComponent(key)}`,
    });
  },
});

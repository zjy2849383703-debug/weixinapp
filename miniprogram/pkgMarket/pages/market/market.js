/** 兼容旧版 tabBar/缓存路径，跳转到主包市集页 */
Page({
  onLoad() {
    wx.switchTab({ url: "/pages/market/market" });
  },
});

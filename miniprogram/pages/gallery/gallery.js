/** 旧版「山海展品」入口已下线：兼容旧链接与缓存，统一回到宠物页 */
Page({
  onLoad() {
    wx.reLaunch({
      url: "/pages/petCards/petCards",
    });
  },
});

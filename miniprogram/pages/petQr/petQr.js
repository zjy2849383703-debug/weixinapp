const { parsePetEggFromOptions } = require("../../utils/petQrEntry");

/**
 * 扫码落地页（非 tabBar），解析 eggKey 后 switchTab 到宠物页并播放破蛋视频。
 * 小程序码请指向：pages/petQr/petQr，scene 填 green / yellow / blue。
 */
Page({
  onLoad(options) {
    let eggKey = parsePetEggFromOptions(options);
    if (!eggKey && typeof wx.getEnterOptionsSync === "function") {
      eggKey = parsePetEggFromOptions(wx.getEnterOptionsSync());
    }
    if (!eggKey) {
      wx.showToast({ title: "二维码无效", icon: "none" });
      setTimeout(() => {
        wx.switchTab({ url: "/pages/petCards/petCards" });
      }, 1600);
      return;
    }
    getApp().globalData.pendingPetEggKey = eggKey;
    wx.switchTab({ url: "/pages/petCards/petCards" });
  },
});

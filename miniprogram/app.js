// app.js
const { resetAllChats } = require("./services/storageService");
const { parsePetEggFromLaunch } = require("./utils/petQrEntry");

App({
  globalData: {
    env: "cloud1-1gnittbkf749828e",
    /** 扫码待打开的神兽：green | yellow | blue */
    pendingPetEggKey: "",
  },
  onLaunch(options) {
    // 每次冷启动都重置会话，确保不保留上次聊天记录
    resetAllChats();
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    }
    this._capturePetQrEntry(options);
  },
  onShow(options) {
    this._capturePetQrEntry(options);
  },
  _capturePetQrEntry(options) {
    const eggKey = parsePetEggFromLaunch(options);
    if (eggKey) {
      this.globalData.pendingPetEggKey = eggKey;
    }
  },
});

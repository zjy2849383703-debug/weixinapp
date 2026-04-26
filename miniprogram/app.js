// app.js
const { resetAllChats } = require("./services/storageService");

App({
  globalData: {
    env: "cloud1-1gnittbkf749828e",
  },
  onLaunch: function () {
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
  },
});

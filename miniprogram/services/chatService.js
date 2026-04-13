/**
 * 将云函数 / DeepSeek 英文错误转为可读中文
 * @param {string} raw
 */
function formatChatError(raw) {
  if (!raw) return "对话失败";
  const s = String(raw);
  if (/Insufficient Balance|insufficient balance|余额不足/i.test(s)) {
    return "DeepSeek 账户余额不足，请到 https://platform.deepseek.com 充值后再试";
  }
  if (/Invalid API Key|invalid_api_key|401/i.test(s)) {
    return "API Key 无效或未配置，请检查云函数环境变量 DEEPSEEK_API_KEY";
  }
  if (
    /timeout|超时|ESOCKETTIMEDOUT|-501002|resource server timeout/i.test(s)
  ) {
    return "请求超时：请①在云开发控制台把云函数 deepseekChat 超时改为 60 秒并重新上传部署；②检查外网与 DeepSeek 服务是否正常";
  }
  if (/Rate limit|429|限流/i.test(s)) {
    return "请求过于频繁，请稍后再试";
  }
  return s.length > 120 ? s.slice(0, 120) + "…" : s;
}

/**
 * @param {string} beastId
 * @param {{ role: string, content: string }[]} messages
 * @returns {Promise<string>}
 */
function sendChat(beastId, messages) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud) {
      reject(new Error("当前基础库不支持云能力"));
      return;
    }
    wx.showLoading({ title: "神兽凝思中…", mask: true });
    wx.cloud.callFunction({
      name: "deepseekChat",
      data: {
        beastId,
        messages: messages.slice(-20),
      },
      /* 小程序 callFunction 与云端执行均以 60s 为常用上限，与云函数 config 保持一致 */
      timeout: 60000,
      success: (res) => {
        wx.hideLoading();
        const r = res.result;
        if (r && r.ok && r.reply) {
          resolve(String(r.reply));
        } else {
          reject(new Error(formatChatError((r && r.err) || "对话失败")));
        }
      },
      fail: (err) => {
        wx.hideLoading();
        const raw =
          (err && err.errMsg) ||
          (err && err.message) ||
          "网络异常，请稍后重试";
        reject(new Error(formatChatError(raw)));
      },
    });
  });
}

module.exports = {
  sendChat,
};

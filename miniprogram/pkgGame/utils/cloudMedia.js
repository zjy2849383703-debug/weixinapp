/**
 * 将云存储 / 网络 / 本地路径解析为 InnerAudio、video 等可用的播放地址
 */

/** 会话内临时链接缓存，减少重复 getTempFileURL */
const tempUrlCache = Object.create(null);

/**
 * @param {string} src cloud:// fileID、https 直链或本地路径
 * @returns {Promise<string>}
 */
function resolvePlayableMediaUrl(src) {
  const raw = String(src || "").trim();
  if (!raw) {
    return Promise.reject(new Error("媒体地址为空"));
  }
  if (/^https?:\/\//i.test(raw)) {
    return Promise.resolve(raw);
  }
  if (raw.startsWith("cloud://")) {
    const cached = tempUrlCache[raw];
    if (cached) {
      return Promise.resolve(cached);
    }
    if (!wx.cloud) {
      return Promise.reject(new Error("当前环境不支持云能力"));
    }
    return new Promise((resolve, reject) => {
      wx.cloud.getTempFileURL({
        fileList: [raw],
        success: (res) => {
          const item = res.fileList && res.fileList[0];
          if (item && item.tempFileURL) {
            tempUrlCache[raw] = item.tempFileURL;
            resolve(item.tempFileURL);
            return;
          }
          reject(
            new Error(
              (item && item.errMsg) || "getTempFileURL 未返回有效链接"
            )
          );
        },
        fail: (err) => {
          reject(
            new Error(
              (err && err.errMsg) || "getTempFileURL 调用失败"
            )
          );
        },
      });
    });
  }
  return Promise.resolve(raw);
}

module.exports = {
  resolvePlayableMediaUrl,
};

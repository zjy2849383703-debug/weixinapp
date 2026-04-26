const PET_HATCH_VIDEOS = {
  // 推荐使用 cloud:// 文件 ID，前端会通过 wx.cloud.getTempFileURL 动态换取临时可访问链接
  // 请到云开发控制台 > 存储，上传后复制“文件 ID”填到这里
  blue: "cloud://cloud1-1gnittbkf749828e.636c-cloud1-1gnittbkf749828e-1421467947/egg-blue.mp4",
  yellow: "cloud://cloud1-1gnittbkf749828e.636c-cloud1-1gnittbkf749828e-1421467947/egg-yellow.mp4",
  green: "cloud://cloud1-1gnittbkf749828e.636c-cloud1-1gnittbkf749828e-1421467947/egg-green.mp4",
};

function isSupportedVideoSrc(src) {
  return /^https:\/\//.test(src) || /^cloud:\/\//.test(src);
}

module.exports = {
  PET_HATCH_VIDEOS,
  isSupportedVideoSrc,
};

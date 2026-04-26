const PET_HATCH_VIDEOS = {
  // 使用可直接访问的 https 视频地址（推荐“永久链接/公开读链接”）
  // 注意：如果你复制的是带 sign 的临时链接，可能会过期导致 403
  blue: "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/egg-blue.mp4?sign=c913e959a4dc7da6c9610928a9bf155f&t=1777185278",
  yellow: "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/egg-yellow.mp4?sign=4567c977ee3929f1f9b1ed16e8488420&t=1777185238",
  green: "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/egg-green.mp4?sign=e1dbb2ead9c6502f42c8c5155b42927c&t=1777185263",
};

function isSupportedVideoSrc(src) {
  return /^https:\/\//.test(src) || /^cloud:\/\//.test(src);
}

module.exports = {
  PET_HATCH_VIDEOS,
  isSupportedVideoSrc,
};

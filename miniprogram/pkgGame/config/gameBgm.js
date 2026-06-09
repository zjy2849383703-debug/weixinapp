/**
 * 互动游戏背景音乐（微信云存储）
 *
 * 配置步骤：
 * 1. 打开微信开发者工具 → 云开发 → 云存储
 * 2. 建议目录：game/ ，上传 mp3（体积尽量小于 2MB，循环播放更省流量）
 * 3. 点击文件右侧「复制 fileID」，粘贴到 FLAPPY_BGM_FILE_ID
 * 4. 将云存储中该文件权限设为「所有用户可读」（或走 getTempFileURL 鉴权）
 *
 * fileID 示例：
 * cloud://cloud1-1gnittbkf749828e.xxxxx/game/flappy-bgm.mp3
 *
 * 也支持云存储「下载地址」https 直链（带 sign 的链接会过期，长期建议用 cloud:// fileID）
 */
const FLAPPY_BGM_FILE_ID =
  "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/obj_wo3DlMOGwrbDjj7DisKw_77594914173_e38b_3bc9_4b8b_753f4fd5019607ea2ee875280fb02625.mp3?sign=e93b00c6e5192a4903c4a205981e635f&t=1778993726";

/** 循环播放时的音量 0~1 */
const FLAPPY_BGM_VOLUME = 0.42;

module.exports = {
  FLAPPY_BGM_FILE_ID,
  FLAPPY_BGM_VOLUME,
};

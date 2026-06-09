/**
 * 三神兽助眠音轨：图片与音频请在此填写后发布。
 * audioSrc 支持 https:// 或 cloud://（需可播放的音频直链）
 */
const EGG_ORDER = ["green", "yellow", "blue"];

const PET_SLEEP_AID_BY_KEY = {
  green: {
    eggKey: "green",
    trackTitle: "相柳·夜潮",
    trackSubtitle: "助眠白噪",
    coverImage: "/images/pet-hatch/pet-green.jpg",
    audioSrc:
      "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/M500004FuPTN0e7m7x.mp3?sign=64c54e1cc82d655ba2abe07545fdba9f&t=1777881744",
  },
  yellow: {
    eggKey: "yellow",
    trackTitle: "冉遗鱼·深梦",
    trackSubtitle: "助眠白噪",
    coverImage: "/images/pet-hatch/pet-yellow.jpg",
    audioSrc:
      "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/M500001t4PhR3UfEzI.mp3?sign=018f5a8d6630b13519e3ce7024b65c1e&t=1777881804",
  },
  blue: {
    eggKey: "blue",
    trackTitle: "大逸·食味",
    trackSubtitle: "助眠白噪",
    coverImage: "/images/pet-hatch/pet-blue.jpg",
    audioSrc:
      "https://636c-cloud1-1gnittbkf749828e-1421467947.tcb.qcloud.la/3139410206.aac?sign=9274e4b25e06e4d09ccb1055fe5bd6b0&t=1777881821",
  },
};

function getSleepAidByEggKey(eggKey) {
  if (!eggKey) return null;
  return PET_SLEEP_AID_BY_KEY[String(eggKey)] || null;
}

module.exports = {
  EGG_ORDER,
  PET_SLEEP_AID_BY_KEY,
  getSleepAidByEggKey,
};

const {
  PET_HATCH_VIDEOS,
  isSupportedVideoSrc,
} = require("../../config/petHatchVideos");

const PETS = {
  green: {
    key: "green",
    label: "相柳的蛋",
    petName: "相柳",
    petImg: "/images/pet-hatch/pet-green.jpg",
    hatchVideo: PET_HATCH_VIDEOS.green,
  },
  yellow: {
    key: "yellow",
    label: "冉遗鱼的蛋",
    petName: "冉遗鱼",
    petImg: "/images/pet-hatch/pet-yellow.jpg",
    hatchVideo: PET_HATCH_VIDEOS.yellow,
  },
  blue: {
    key: "blue",
    label: "大逸的蛋",
    petName: "大逸",
    petImg: "/images/pet-hatch/pet-blue.jpg",
    hatchVideo: PET_HATCH_VIDEOS.blue,
  },
};

Page({
  data: {
    stage: "garden", // garden | hatching | pet
    eggs: [PETS.green, PETS.yellow, PETS.blue],
    currentEggKey: "",
    currentPetName: "",
    currentPetImg: "",
    currentVideoSrc: "",
  },

  onShow() {
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar && tabBar.setData) {
      tabBar.setData({ hidden: false });
    }
  },

  // Keep signed URLs valid and avoid malformed query strings.
  addCacheBuster(src) {
    if (!src) return "";
    // Signed URLs (including wx.cloud temp links) can become invalid
    // if we append extra query params.
    if (/[?&]sign=/.test(src) || /[?&]Signature=/.test(src)) {
      return src;
    }
    return `${src}${src.indexOf("?") >= 0 ? "&" : "?"}t=${Date.now()}`;
  },

  async onTapEgg(e) {
    const eggKey = e && e.currentTarget ? e.currentTarget.dataset.key : "";
    const picked = PETS[eggKey];
    if (!picked) return;
    if (!isSupportedVideoSrc(picked.hatchVideo)) {
      wx.showToast({
        title: "请先配置孵化视频链接",
        icon: "none",
      });
      console.warn("[petCards] invalid hatch video src", {
        eggKey,
        hatchVideo: picked.hatchVideo,
      });
      return;
    }

    wx.showLoading({
      title: "孵化中...",
      mask: true,
    });
    const resolvedSrc = picked.hatchVideo;
    wx.hideLoading();
    if (!resolvedSrc) {
      wx.showToast({
        title: "孵化视频地址无效",
        icon: "none",
      });
      console.error("[petCards] invalid hatch video src", {
        eggKey,
        hatchVideo: picked.hatchVideo,
      });
      return;
    }

    this.setData({
      stage: "hatching",
      currentEggKey: eggKey,
      currentPetName: picked.petName,
      currentPetImg: picked.petImg,
      currentVideoSrc: this.addCacheBuster(resolvedSrc),
    });
  },

  onHatchVideoEnd() {
    this.setData({
      stage: "pet",
    });
  },

  onHatchVideoError(e) {
    const detailErr =
      e && e.detail && e.detail.errMsg ? String(e.detail.errMsg) : "unknown";
    wx.showToast({
      title: "孵化视频加载失败",
      icon: "none",
    });
    console.error("[petCards] hatch video load error", {
      src: this.data.currentVideoSrc,
      errMsg: detailErr,
    });
    this.onBackToGarden();
  },

  onBackToGarden() {
    this.setData({
      stage: "garden",
      currentEggKey: "",
      currentPetName: "",
      currentPetImg: "",
      currentVideoSrc: "",
    });
  },

  onPetAction(e) {
    const action =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset.action
        : "";
    if (!action) return;

    if (action === "assist") {
      const eggKey = this.data.currentEggKey;
      if (!eggKey) return;
      wx.navigateTo({
        url: `/pages/petSleepAid/petSleepAid?eggKey=${encodeURIComponent(eggKey)}`,
      });
      return;
    }

    if (action === "chat") {
      const EGG_TO_BEAST = {
        green: "xiangliu",
        yellow: "ranyiyu",
        blue: "taotie",
      };
      const beastId = EGG_TO_BEAST[this.data.currentEggKey];
      if (!beastId) return;
      wx.navigateTo({
        url: `/pages/chat/chat?beastId=${encodeURIComponent(beastId)}`,
      });
      return;
    }

    if (action === "interact") {
      wx.navigateTo({
        url: "/pages/interactive/interactive",
      });
      return;
    }

    wx.showToast({
      title: "功能开发中",
      icon: "none",
    });
    console.log("[petCards] pet action", {
      action,
      eggKey: this.data.currentEggKey,
    });
  },
});

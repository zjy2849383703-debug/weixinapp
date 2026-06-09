const {
  PET_HATCH_VIDEOS,
  isSupportedVideoSrc,
} = require("../../config/petHatchVideos");
const { parsePetEggFromLaunch } = require("../../utils/petQrEntry");

/** 各神兽底部操作：冉遗鱼助眠+聊天，大逸/相柳互动+聊天 */
const PET_ACTIONS = {
  yellow: [
    { action: "assist", label: "助眠" },
    { action: "chat", label: "聊天" },
  ],
  blue: [
    { action: "interact", label: "互动" },
    { action: "chat", label: "聊天" },
  ],
  green: [
    { action: "interact", label: "互动" },
    { action: "chat", label: "聊天" },
  ],
};

function getPetActions(eggKey) {
  return PET_ACTIONS[eggKey] || [];
}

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
    petActions: [],
  },

  onShow() {
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar && tabBar.setData) {
      tabBar.setData({ hidden: this.data.stage === "pet" });
    }
    this.consumePendingPetQrEntry();
  },

  /** 扫码进入：先播放对应蛋的破蛋视频，结束后再进神兽界面 */
  consumePendingPetQrEntry() {
    const app = getApp();
    let eggKey = app.globalData.pendingPetEggKey;
    if (!eggKey && typeof wx.getEnterOptionsSync === "function") {
      eggKey = parsePetEggFromLaunch(wx.getEnterOptionsSync());
    }
    if (!eggKey) return;
    app.globalData.pendingPetEggKey = "";
    this.startHatchByEggKey(eggKey);
  },

  /**
   * 开始播放破蛋视频（扫码与点击蛋共用）
   * @param {string} eggKey green | yellow | blue
   * @returns {boolean} 是否成功进入孵化阶段
   */
  startHatchByEggKey(eggKey) {
    const picked = PETS[eggKey];
    if (!picked) return false;
    if (!isSupportedVideoSrc(picked.hatchVideo)) {
      wx.showToast({
        title: "请先配置孵化视频链接",
        icon: "none",
      });
      console.warn("[petCards] invalid hatch video src", {
        eggKey,
        hatchVideo: picked.hatchVideo,
      });
      return false;
    }
    this.setData({
      stage: "hatching",
      currentEggKey: eggKey,
      currentPetName: picked.petName,
      currentPetImg: picked.petImg,
      currentVideoSrc: this.addCacheBuster(picked.hatchVideo),
    });
    return true;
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

  onTapEgg(e) {
    const eggKey = e && e.currentTarget ? e.currentTarget.dataset.key : "";
    if (!eggKey) return;
    wx.showLoading({ title: "孵化中...", mask: true });
    this.startHatchByEggKey(eggKey);
    wx.hideLoading();
  },

  onHatchVideoEnd() {
    const eggKey = this.data.currentEggKey;
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar && tabBar.setData) {
      tabBar.setData({ hidden: true });
    }
    this.setData({
      stage: "pet",
      petActions: getPetActions(eggKey),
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
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar && tabBar.setData) {
      tabBar.setData({ hidden: false });
    }
    this.setData({
      stage: "garden",
      currentEggKey: "",
      currentPetName: "",
      currentPetImg: "",
      currentVideoSrc: "",
      petActions: [],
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
      if (eggKey !== "yellow") return;
      wx.navigateTo({
        url: `/pkgPet/pages/petSleepAid/petSleepAid?eggKey=${encodeURIComponent(eggKey)}`,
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
        url: `/pkgPet/pages/chat/chat?beastId=${encodeURIComponent(beastId)}`,
      });
      return;
    }

    if (action === "interact") {
      const eggKey = this.data.currentEggKey;
      if (eggKey === "blue") {
        wx.navigateTo({
          url: "/pkgGame/pages/interactive/interactive",
          fail: (err) => {
            console.error("[petCards] navigate interactive failed", err);
            wx.showToast({ title: "无法打开互动", icon: "none" });
          },
        });
        return;
      }
      if (eggKey === "green") {
        wx.navigateTo({
          url: "/pkgGame/pages/xiangliuShooter/xiangliuShooter",
          fail: (err) => {
            console.error("[petCards] navigate xiangliuShooter failed", err);
            wx.showToast({ title: "无法打开互动", icon: "none" });
          },
        });
        return;
      }
      wx.showToast({ title: "请先孵化神兽", icon: "none" });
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

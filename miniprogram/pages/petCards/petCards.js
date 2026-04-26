const {
  PET_HATCH_VIDEOS,
  isSupportedVideoSrc,
} = require("../../config/petHatchVideos");

const PETS = {
  green: {
    key: "green",
    label: "绿蛋",
    petName: "绿色神兽",
    petImg: "/images/pet-hatch/pet-green.png",
    hatchVideo: PET_HATCH_VIDEOS.green,
  },
  yellow: {
    key: "yellow",
    label: "黄蛋",
    petName: "黄色神兽",
    petImg: "/images/pet-hatch/pet-yellow.png",
    hatchVideo: PET_HATCH_VIDEOS.yellow,
  },
  blue: {
    key: "blue",
    label: "蓝蛋",
    petName: "蓝色神兽",
    petImg: "/images/pet-hatch/pet-blue.png",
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
    resolveErrorMsg: "",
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

  async resolveVideoSrc(rawSrc) {
    if (!rawSrc) return "";
    if (/^cloud:\/\//.test(rawSrc)) {
      if (!wx.cloud || !wx.cloud.getTempFileURL) {
        this.setData({
          resolveErrorMsg: "当前基础库不支持云能力",
        });
        return "";
      }
      try {
        // Prefer cloud function so the temporary URL is generated
        // with cloud-side authority.
        const viaFunc = await wx.cloud.callFunction({
          name: "getHatchVideoUrl",
          data: { fileID: rawSrc },
        });
        const funcResult = viaFunc && viaFunc.result ? viaFunc.result : null;
        if (funcResult && funcResult.ok && funcResult.tempFileURL) {
          this.setData({
            resolveErrorMsg: "",
          });
          return funcResult.tempFileURL;
        }

        // Fallback for local debugging before function deploy.
        const res = await wx.cloud.getTempFileURL({
          fileList: [rawSrc],
        });
        const fileItem =
          res && res.fileList && res.fileList.length > 0 ? res.fileList[0] : null;
        if (fileItem && fileItem.tempFileURL) {
          this.setData({
            resolveErrorMsg: "",
          });
          return fileItem.tempFileURL;
        }

        const detail =
          (funcResult && funcResult.err) ||
          (fileItem && (fileItem.errMsg || fileItem.code || fileItem.status)) ||
          "未返回临时链接";
        this.setData({
          resolveErrorMsg: String(detail),
        });
        console.error("[petCards] resolve cloud video failed", {
          rawSrc,
          funcResult,
          fileItem,
          res,
        });
        return "";
      } catch (err) {
        this.setData({
          resolveErrorMsg:
            (err && (err.errMsg || err.message)) || "云函数取链接失败",
        });
        console.error("[petCards] resolveVideoSrc exception", { rawSrc, err });
        return "";
      }
    }
    this.setData({
      resolveErrorMsg: "",
    });
    return rawSrc;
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
    const resolvedSrc = await this.resolveVideoSrc(picked.hatchVideo);
    wx.hideLoading();
    if (!resolvedSrc) {
      wx.showToast({
        title: this.data.resolveErrorMsg
          ? "取视频链接失败"
          : "孵化视频地址无效",
        icon: "none",
      });
      console.error("[petCards] resolveVideoSrc returned empty", {
        eggKey,
        hatchVideo: picked.hatchVideo,
        resolveErrorMsg: this.data.resolveErrorMsg,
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
});

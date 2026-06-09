const {
  EGG_ORDER,
  getSleepAidByEggKey,
} = require("../../config/petSleepAid");

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) {
    return "00:00";
  }
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

Page({
  data: {
    navPaddingTop: 48,
    coverImage: "",
    trackTitle: "",
    trackSubtitle: "",
    hasAudio: false,
    isPlaying: false,
    progress: 0,
    currentTimeText: "00:00",
    durationText: "00:00",
  },

  onLoad(query) {
    const sys = wx.getSystemInfoSync();
    const topPad =
      (sys.safeArea && sys.safeArea.top > 0
        ? sys.safeArea.top
        : sys.statusBarHeight) || 20;
    this.setData({ navPaddingTop: topPad + 6 });

    const eggKey = query && query.eggKey ? String(query.eggKey) : "";
    const meta = getSleepAidByEggKey(eggKey);
    if (!meta) {
      wx.showToast({ title: "未找到该神兽助眠", icon: "none" });
      setTimeout(() => wx.navigateBack(), 400);
      return;
    }

    this.eggKey = eggKey;
    this._audio = null;
    this._seeking = false;

    this.setData({
      coverImage: meta.coverImage,
      trackTitle: meta.trackTitle,
      trackSubtitle: meta.trackSubtitle,
      hasAudio: !!meta.audioSrc,
    });

    if (meta.audioSrc) {
      this.attachAudio(meta.audioSrc);
    }
  },

  onHide() {
    if (this._audio && this.data.isPlaying) {
      this._audio.pause();
      this.setData({ isPlaying: false });
    }
  },

  onUnload() {
    this.detachAudio();
  },

  attachAudio(src) {
    this.detachAudio();
    const ctx = wx.createInnerAudioContext();
    this._audio = ctx;
    ctx.src = src;
    ctx.obeyMuteSwitch = false;

    ctx.onCanplay(() => {
      const d = ctx.duration;
      if (d && d > 0) {
        this.setData({ durationText: formatTime(d) });
      }
    });

    ctx.onTimeUpdate(() => {
      if (this._seeking) return;
      const d = ctx.duration;
      const c = ctx.currentTime;
      if (!d || d <= 0) return;
      this.setData({
        progress: (c / d) * 100,
        currentTimeText: formatTime(c),
        durationText: formatTime(d),
      });
    });

    ctx.onEnded(() => {
      this.setData({ isPlaying: false, progress: 0, currentTimeText: "00:00" });
    });

    ctx.onStop(() => {
      this.setData({ isPlaying: false });
    });

    ctx.onError((err) => {
      console.error("[petSleepAid] audio error", err);
      wx.showToast({ title: "音频加载失败", icon: "none" });
      this.setData({ isPlaying: false });
    });
  },

  detachAudio() {
    if (this._audio) {
      try {
        this._audio.stop();
        this._audio.destroy();
      } catch (e) {
        console.warn("[petSleepAid] detachAudio", e);
      }
      this._audio = null;
    }
  },

  applyMeta(meta) {
    const hasAudio = !!(meta && meta.audioSrc);
    this.setData({
      coverImage: meta.coverImage,
      trackTitle: meta.trackTitle,
      trackSubtitle: meta.trackSubtitle,
      hasAudio,
      isPlaying: false,
      progress: 0,
      currentTimeText: "00:00",
      durationText: "00:00",
    });
    this.detachAudio();
    if (hasAudio) {
      this.attachAudio(meta.audioSrc);
    }
  },

  onBack() {
    wx.navigateBack();
  },

  onTogglePlay() {
    if (!this.data.hasAudio || !this._audio) {
      wx.showToast({
        title: "请先在 pkgPet/config/petSleepAid.js 中配置音频",
        icon: "none",
      });
      return;
    }
    if (this.data.isPlaying) {
      this._audio.pause();
      this.setData({ isPlaying: false });
    } else {
      this._audio.play();
      this.setData({ isPlaying: true });
    }
  },

  onSliderChanging(e) {
    this._seeking = true;
    const pct = Number(e.detail.value);
    const ctx = this._audio;
    const d = ctx && ctx.duration ? ctx.duration : 0;
    if (d > 0) {
      this.setData({
        progress: pct,
        currentTimeText: formatTime((pct / 100) * d),
      });
    } else {
      this.setData({ progress: pct });
    }
  },

  onSliderChange(e) {
    const pct = Number(e.detail.value);
    const ctx = this._audio;
    if (ctx && ctx.duration && ctx.duration > 0) {
      const pos = (pct / 100) * ctx.duration;
      ctx.seek(pos);
      this.setData({
        progress: pct,
        currentTimeText: formatTime(pos),
        durationText: formatTime(ctx.duration),
      });
    }
    this._seeking = false;
  },

  onPrev() {
    const wasPlaying = this.data.isPlaying;
    const i = EGG_ORDER.indexOf(this.eggKey);
    if (i < 0) return;
    const prevKey = EGG_ORDER[(i - 1 + EGG_ORDER.length) % EGG_ORDER.length];
    const meta = getSleepAidByEggKey(prevKey);
    if (!meta) return;
    this.eggKey = prevKey;
    this.applyMeta(meta);
    if (wasPlaying && this._audio && this.data.hasAudio) {
      this._audio.play();
      this.setData({ isPlaying: true });
    }
  },

  onNext() {
    const wasPlaying = this.data.isPlaying;
    const i = EGG_ORDER.indexOf(this.eggKey);
    if (i < 0) return;
    const nextKey = EGG_ORDER[(i + 1) % EGG_ORDER.length];
    const meta = getSleepAidByEggKey(nextKey);
    if (!meta) return;
    this.eggKey = nextKey;
    this.applyMeta(meta);
    if (wasPlaying && this._audio && this.data.hasAudio) {
      this._audio.play();
      this.setData({ isPlaying: true });
    }
  },
});

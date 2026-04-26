const STORAGE_KEY = "SHJ_CHECKIN_V1";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function getWeekKeys() {
  // Monday-first week
  const now = new Date();
  const day = now.getDay(); // 0 Sun .. 6 Sat
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);
  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  });
}

function defaultSave() {
  return {
    totalDays: 0,
    lastDate: "",
    days: {}, // { 'YYYY-MM-DD': true }
  };
}

function loadSave() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY);
    if (raw && typeof raw === "object") {
      return {
        ...defaultSave(),
        ...raw,
        days: raw.days && typeof raw.days === "object" ? raw.days : {},
      };
    }
  } catch (e) {
    console.warn("load checkin", e);
  }
  return defaultSave();
}

function saveSave(data) {
  try {
    wx.setStorageSync(STORAGE_KEY, data);
  } catch (e) {
    console.warn("save checkin", e);
  }
}

Page({
  data: {
    totalDays: 0,
    todayChecked: false,
    lastDate: "尚未打卡",
    week: [],
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const save = loadSave();
    const today = getTodayKey();
    const weekKeys = getWeekKeys();
    const labels = ["一", "二", "三", "四", "五", "六", "日"];
    this.setData({
      totalDays: Number(save.totalDays || 0),
      todayChecked: !!save.days[today],
      lastDate: save.lastDate || "尚未打卡",
      week: weekKeys.map((k, idx) => ({
        key: k,
        label: labels[idx],
        checked: !!save.days[k],
      })),
    });
  },

  onCheckIn() {
    const save = loadSave();
    const today = getTodayKey();
    if (save.days[today]) {
      wx.showToast({ title: "今天已打卡", icon: "none" });
      return;
    }
    save.days[today] = true;
    save.lastDate = today;
    save.totalDays = Number(save.totalDays || 0) + 1;
    saveSave(save);
    this.refresh();
    wx.showToast({ title: "打卡成功", icon: "success" });
  },
});


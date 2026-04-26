const STORAGE_KEY = "SHJ_CHECKIN_V1";

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

Page({
  data: {
    totalDays: 0,
    todayChecked: false,
    lastDate: ""
  },

  onShow() {
    const save = wx.getStorageSync(STORAGE_KEY) || {};
    const today = getTodayKey();
    this.setData({
      totalDays: Number(save.totalDays || 0),
      todayChecked: save.lastDate === today,
      lastDate: save.lastDate || "尚未打卡"
    });
  },

  onCheckIn() {
    if (this.data.todayChecked) {
      wx.showToast({ title: "今天已打卡", icon: "none" });
      return;
    }
    const today = getTodayKey();
    const nextTotal = this.data.totalDays + 1;
    wx.setStorageSync(STORAGE_KEY, {
      totalDays: nextTotal,
      lastDate: today
    });
    this.setData({
      totalDays: nextTotal,
      todayChecked: true,
      lastDate: today
    });
    wx.showToast({ title: "打卡成功", icon: "success" });
  }
});

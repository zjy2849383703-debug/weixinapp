Page({
  data: {
    features: [
      { key: "dailyAnime", text: "每日动漫", iconText: "⌂" },
      { key: "story", text: "山海剧情", iconText: "✉" },
      { key: "checkIn", text: "每日打卡", iconText: "◫" },
      { key: "unlock", text: "卡片解锁", iconText: "◍" }
    ],
    products: [
      { id: "toy-1", name: "神兽毛绒·青绿款" },
      { id: "toy-2", name: "神兽毛绒·乳白款" },
      { id: "desk-1", name: "桌面日历摆件" },
      { id: "print-1", name: "山海版画装饰" }
    ]
  },

  onTapFeature(e) {
    const key = e.currentTarget.dataset.key;
    const routeMap = {
      dailyAnime: "/pages/dailyComic/dailyComic",
      story: "/pages/highlight/highlight",
      checkIn: "/pages/checkin/checkin",
      unlock: "/pages/petCardCollection/petCardCollection"
    };
    const url = routeMap[key];
    if (!url) return;
    wx.navigateTo({ url });
  }
});

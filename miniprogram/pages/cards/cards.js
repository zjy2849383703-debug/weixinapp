Page({
  onTapDailyComic() {
    wx.navigateTo({
      url: "/pages/dailyComic/dailyComic"
    });
  },

  onTapPetCards() {
    wx.navigateTo({
      url: "/pages/petCardCollection/petCardCollection",
    });
  },

  onTapHighlightStory() {
    wx.navigateTo({
      url: "/pages/highlight/highlight"
    });
  },

  onTapKnowledge() {
    wx.navigateTo({
      url: "/pages/chat/chat?beastId=shanhaidianjisi"
    });
  }
});

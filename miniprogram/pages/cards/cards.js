Page({
  onTapDailyComic() {
    wx.navigateTo({
      url: "/pkgComic/pages/dailyComic/dailyComic"
    });
  },

  onTapPetCards() {
    wx.navigateTo({
      url: "/pkgCards/pages/petCardCollection/petCardCollection",
    });
  },

  onTapHighlightStory() {
    wx.navigateTo({
      url: "/pkgHighlight/pages/highlight/highlight"
    });
  },

  onTapKnowledge() {
    wx.navigateTo({
      url: "/pkgPet/pages/chat/chat?beastId=shanhaidianjisi"
    });
  }
});

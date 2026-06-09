const { BEAST_LIST } = require("../../config/beasts");
const { setActiveBeastId } = require("../../services/storageService");

Page({
  data: {
    list: [],
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const list = BEAST_LIST.map((beast) => ({
      beastKey: beast.id,
      beast,
    }));
    this.setData({ list });
  },

  onSelect(e) {
    const id = e.detail && e.detail.id;
    if (!id) return;
    setActiveBeastId(id);
    wx.navigateTo({
      url: "/pkgPet/pages/chat/chat?beastId=" + encodeURIComponent(id),
    });
  },
});

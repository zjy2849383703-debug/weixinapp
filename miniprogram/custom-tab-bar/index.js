Component({
  data: {
    hidden: false,
    selected: 0,
    list: [
      { pagePath: "/pages/petCards/petCards" },
      { pagePath: "/pages/cards/cards" },
      { pagePath: "/pages/market/market" },
      { pagePath: "/pages/map/map" }
    ]
  },

  methods: {
    onSwitchTab(event) {
      const index = Number(event.currentTarget.dataset.index);
      const item = this.data.list[index];
      if (!item) {
        return;
      }
      wx.switchTab({
        url: item.pagePath
      });
    },

    updateSelected() {
      const pages = getCurrentPages();
      if (!pages.length) {
        return;
      }
      const current = `/${pages[pages.length - 1].route}`;
      const nextIndex = this.data.list.findIndex((item) => item.pagePath === current);
      if (nextIndex >= 0 && nextIndex !== this.data.selected) {
        this.setData({ selected: nextIndex });
      }
    }
  },

  lifetimes: {
    attached() {
      this.updateSelected();
    }
  },

  pageLifetimes: {
    show() {
      this.updateSelected();
    }
  }
});

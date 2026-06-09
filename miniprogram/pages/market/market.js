const { getMarketProductsByCategory } = require("../../config/marketProducts");

Page({
  data: {
    searchKeyword: "",
    allProducts: [],
    products: [],
    shortcuts: [
      { key: "dailyComic", text: "每日动漫" },
      { key: "highlight", text: "山海剧情" },
      { key: "dailyCheckin", text: "每日打卡" },
      { key: "petCards", text: "卡片解锁" },
    ],
  },

  onLoad() {
    this.refreshProducts();
  },

  refreshProducts() {
    const rawList = getMarketProductsByCategory("推荐");
    const allProducts = rawList.map((item) => ({
      ...item,
      soldCount: Math.floor(Math.random() * 100) + 1,
    }));
    this.setData({
      allProducts,
    });
    this.applySearchFilter();
  },

  applySearchFilter() {
    const keyword = (this.data.searchKeyword || "").trim().toLowerCase();
    const source = this.data.allProducts || [];
    if (!keyword) {
      this.setData({ products: source });
      return;
    }
    const products = source.filter((item) => {
      const name = item && item.name ? String(item.name).toLowerCase() : "";
      const description =
        item && item.description ? String(item.description).toLowerCase() : "";
      const price = item && item.price ? String(item.price).toLowerCase() : "";
      return (
        name.indexOf(keyword) >= 0 ||
        description.indexOf(keyword) >= 0 ||
        price.indexOf(keyword) >= 0
      );
    });
    this.setData({ products });
  },

  onSearchInput(e) {
    const value =
      e && e.detail && typeof e.detail.value === "string" ? e.detail.value : "";
    this.setData(
      {
        searchKeyword: value,
      },
      () => this.applySearchFilter()
    );
  },

  onSearchConfirm() {
    this.applySearchFilter();
  },

  onClearSearch() {
    this.setData(
      {
        searchKeyword: "",
      },
      () => this.applySearchFilter()
    );
  },

  onTapProduct(e) {
    const dataset =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset
        : {};
    const id = dataset.id || "";
    const sold = Number(dataset.sold);
    if (!id) return;
    const soldParam = Number.isFinite(sold) ? sold : 1;
    wx.navigateTo({
      url: `/pkgMarket/pages/marketDetail/marketDetail?id=${encodeURIComponent(
        id
      )}&sold=${soldParam}`,
    });
  },

  onTapShortcut(e) {
    const key =
      e && e.currentTarget && e.currentTarget.dataset
        ? e.currentTarget.dataset.key
        : "";
    const routeMap = {
      dailyComic: "/pkgComic/pages/dailyComic/dailyComic",
      highlight: "/pkgHighlight/pages/highlight/highlight",
      dailyCheckin: "/pages/dailyCheckin/dailyCheckin",
      petCards: "/pkgCards/pages/petCardCollection/petCardCollection",
    };
    const url = routeMap[key];
    if (!url) return;
    wx.navigateTo({ url });
  },
});

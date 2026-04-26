const STORAGE_KEY = "PET_CARD_COLLECTION_V1";

const BASE_CARDS = [
  { id: "dayi", name: "大逸", img: "/pkgCards/images/pet-cards/dayi.png" },
  {
    id: "ranyiyu",
    name: "冉遗鱼",
    img: "/pkgCards/images/pet-cards/ranyiyu.png",
  },
  {
    id: "xiangliu",
    name: "相柳",
    img: "/pkgCards/images/pet-cards/xiangliu.png",
  },
];

function loadCollectedSet() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY);
    if (raw && Array.isArray(raw.collectedIds)) {
      return new Set(raw.collectedIds.map(String));
    }
  } catch (e) {
    console.warn("load pet card collection", e);
  }
  return new Set();
}

function saveCollectedSet(set) {
  try {
    wx.setStorageSync(STORAGE_KEY, { collectedIds: Array.from(set) });
  } catch (e) {
    console.warn("save pet card collection", e);
    wx.showToast({ title: "保存失败", icon: "none" });
  }
}

Page({
  data: {
    cards: [],
    collectedCount: 0,
    showSheet: false,
    activeCard: null,
  },

  onLoad() {
    this.collected = loadCollectedSet();
    this.refreshCards();
  },

  refreshCards() {
    const cards = BASE_CARDS.map((c) => ({
      ...c,
      collected: this.collected.has(c.id),
    }));
    const collectedCount = cards.filter((c) => c.collected).length;
    this.setData({ cards, collectedCount });

    const active = this.data.activeCard;
    if (active && active.id) {
      const nextActive = cards.find((c) => c.id === active.id) || null;
      this.setData({ activeCard: nextActive });
    }
  },

  onTapCard(e) {
    const id = e && e.currentTarget ? e.currentTarget.dataset.id : "";
    const card = this.data.cards.find((c) => c.id === id);
    if (!card) return;
    this.setData({ showSheet: true, activeCard: card });
  },

  onCloseSheet() {
    this.setData({ showSheet: false, activeCard: null });
  },

  onSheetTap() {},

  onPreviewActive() {
    const card = this.data.activeCard;
    if (!card) return;
    wx.previewImage({
      current: card.img,
      urls: [card.img],
    });
  },

  onToggleCollected() {
    const card = this.data.activeCard;
    if (!card) return;
    if (this.collected.has(card.id)) {
      this.collected.delete(card.id);
    } else {
      this.collected.add(card.id);
    }
    saveCollectedSet(this.collected);
    this.refreshCards();
  },
});


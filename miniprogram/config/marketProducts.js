const DEFAULT_COVER = "/images/ui/knowledge-bg.png";

const MARKET_CATEGORIES = ["推荐", "政府补贴", "水果", "食品", "家纺", "电器"];

const MARKET_PRODUCTS = [
  {
    id: "mk-001",
    name: "山海零食组合包",
    category: "食品",
    price: "34.9",
    soldText: "已抢17.5万+件",
    badge: "百亿补贴",
    cover: "/pkgCards/images/pet-cards/dayi.png",
    detailImages: ["/pkgCards/images/pet-cards/dayi.png", DEFAULT_COVER],
    description:
      "包含多款休闲零食，适合追剧和办公室补给。活动价期间库存有限，先到先得。",
  },
  {
    id: "mk-002",
    name: "神兽护颈记忆枕",
    category: "家纺",
    price: "79",
    soldText: "本店已拼6226件",
    badge: "旗舰店",
    cover: "/pkgCards/images/pet-cards/ranyiyu.png",
    detailImages: ["/pkgCards/images/pet-cards/ranyiyu.png", DEFAULT_COVER],
    description:
      "慢回弹材质，贴合颈部曲线。适合午休、居家、差旅使用，缓解久坐疲劳。",
  },
  {
    id: "mk-003",
    name: "山海红果礼盒",
    category: "水果",
    price: "30.9",
    soldText: "已抢131件",
    badge: "5.1大促",
    cover: "/pkgCards/images/pet-cards/xiangliu.png",
    detailImages: ["/pkgCards/images/pet-cards/xiangliu.png", DEFAULT_COVER],
    description:
      "精选当季红果，果肉紧实，酸甜平衡。冷链配送，坏果包赔。",
  },
  {
    id: "mk-004",
    name: "古法抹茶粉",
    category: "食品",
    price: "6.49",
    soldText: "本店已拼2589件",
    badge: "现货现发",
    cover: DEFAULT_COVER,
    detailImages: [DEFAULT_COVER],
    description:
      "手工研磨抹茶粉，香气浓郁。可冲饮、可烘焙，适合家庭日常使用。",
  },
  {
    id: "mk-005",
    name: "双倍辣火鸡面",
    category: "食品",
    price: "19.9",
    soldText: "已售1.2万件",
    badge: "爆款",
    cover: DEFAULT_COVER,
    detailImages: [DEFAULT_COVER],
    description:
      "劲辣口感，适合重口味爱好者。建议搭配牛奶或酸奶减轻辣感。",
  },
  {
    id: "mk-006",
    name: "无线耳机硅胶保护套",
    category: "电器",
    price: "9.9",
    soldText: "已售8622件",
    badge: "新品",
    cover: DEFAULT_COVER,
    detailImages: [DEFAULT_COVER],
    description:
      "柔软防摔，贴合收纳。附防丢挂绳，通勤运动更省心。",
  },
];

function getMarketProductsByCategory(category) {
  if (!category || category === "推荐") {
    return MARKET_PRODUCTS;
  }
  return MARKET_PRODUCTS.filter((item) => item.category === category);
}

function getMarketProductById(id) {
  return MARKET_PRODUCTS.find((item) => item.id === id) || null;
}

module.exports = {
  MARKET_CATEGORIES,
  MARKET_PRODUCTS,
  getMarketProductsByCategory,
  getMarketProductById,
};


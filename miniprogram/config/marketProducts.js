const DEFAULT_COVER = "/images/ui/knowledge-bg.png";

const MARKET_CATEGORIES = ["推荐", "政府补贴", "水果", "食品", "家纺", "电器"];

// 由你后续上传的 8 个商品填充
const MARKET_PRODUCTS = [
  {
    id: "mk-001",
    name: "山海经冉遗鱼御梦系列",
    category: "推荐",
    price: "177",
    cover: "/images/market-products/mk-001.png",
    // 无详情图：用封面作为轮播图
    detailImages: ["/images/market-products/mk-001.png"],
    description:
      "《西山经》载：冉遗鱼，食之使人不眯，可以御凶。\n如今这只来自英鞮山的小异兽，化作暖融融的毛绒形态，\n带着千年传说里的安眠护佑，陪你度过每个夜晚。\n枕着它入眠，邪祟不侵，噩梦退散，夜夜好眠。",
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
  DEFAULT_COVER,
  getMarketProductsByCategory,
  getMarketProductById,
};


const DEFAULT_COVER = "/images/ui/knowledge-bg.jpg";

const MARKET_CATEGORIES = ["推荐", "政府补贴", "水果", "食品", "家纺", "电器"];

// 由你后续上传的 8 个商品填充
const MARKET_PRODUCTS = [
  {
    id: "mk-001",
    name: "山海经冉遗鱼御梦系列",
    category: "推荐",
    price: "177",
    cover: "/images/market-products/mk-001.jpg",
    // 无详情图：用封面作为轮播图
    detailImages: ["/images/market-products/mk-001.jpg"],
    description:
      "《西山经》载：冉遗鱼，食之使人不眯，可以御凶。\n如今这只来自英鞮山的小异兽，化作暖融融的毛绒形态，\n带着千年传说里的安眠护佑，陪你度过每个夜晚。\n枕着它入眠，邪祟不侵，噩梦退散，夜夜好眠。",
  },
  {
    id: "mk-002",
    name: "冉遗鱼神兽新年穿搭",
    category: "推荐",
    price: "109",
    cover: "/images/market-products/mk-002.jpg",
    detailImages: ["/images/market-products/mk-002.jpg"],
    description:
      "《西山经》载冉遗鱼，御凶安梦，护佑长夜。\n岁序更新，瑞兽也添了新装。\n红帽覆顶，红巾围肩，一身暖融融的年节装束，\n是来自山海的新年贺礼，为你驱晦纳福，护佑岁岁安澜。\n抱一只回家，让瑞兽陪你辞旧迎新，好梦年年。",
  },
  {
    id: "mk-003",
    name: "山海经冉遗鱼NFC系列",
    category: "推荐",
    price: "298",
    cover: "/images/market-products/mk-003.jpg",
    detailImages: ["/images/market-products/mk-003.jpg"],
    description:
      "《西山经》有载，冉遗鱼居英鞮之山，食之使人不眯，可御凶邪。\n今瑞兽携山海秘语而来，藏NFC灵芯于身，\n轻触之间，便能唤醒沉睡的上古传说，解锁专属御梦祝辞。\n千年护佑之能，借科技之形重现，\n抱它在怀，既是软绒暖意，也是跨越古今的安心守护。",
  },
  {
    id: "mk-004",
    name: "冉遗鱼美梦成真NFC系列",
    category: "推荐",
    price: "398",
    cover: "/images/market-products/mk-004.jpg",
    detailImages: ["/images/market-products/mk-004.jpg"],
    description:
      "《西山经》中冉遗鱼，御凶辟晦，能护人不眯，守一夜清梦。\n今携山海灵韵而来，藏NFC灵芯于身，承上古护梦之诺。\n轻触间，唤醒专属祝语，让“美梦成真”的祈愿化作可触的暖意。\n长夜漫漫，瑞兽为你留一盏灯，无论多晚，都等你回家，伴你安枕，好梦终圆。",
  },
  {
    id: "mk-005",
    name: "山海经相柳自由的勇气玩偶",
    category: "推荐",
    price: "129",
    cover: "/images/market-products/mk-005.jpg",
    detailImages: ["/images/market-products/mk-005.jpg"],
    description:
      "《海外北经》载相柳，九首蛇身，性烈不羁，虽为凶神，却自有不屈风骨。\n今化软萌玩偶，承其桀骜之魂，赠你打破桎梏的勇气。\n它说“要坏要狠，更要自由”，这是山海凶兽藏在软绒里的宣言。\n抱它在怀，便有了直面世俗的底气，敢挣脱规训，敢奔赴心之所向，活成不被定义的自己。",
  },
  {
    id: "mk-006",
    name: "山海经相柳自由的勇气NFC系列",
    category: "推荐",
    price: "369",
    cover: "/images/market-products/mk-006.jpg",
    detailImages: ["/images/market-products/mk-006.jpg"],
    description:
      "《海外北经》载，相柳九首蛇身，桀骜不驯，虽为凶神，却有破局立世的勇毅风骨。今化软萌玩偶，更藏NFC灵芯于身，将山海凶兽的不羁魂灵，凝作触手可及的勇气。\n\n轻触间，便能唤醒它藏了千年的宣言：不被规训，不畏眼光，要活成自己的模样。抱它在怀，便有了挣脱桎梏的底气，敢说“不”，敢赴心之所向，以一身桀骜，换一生自由。",
  },
  {
    id: "mk-007",
    name: "大逸周边眼罩",
    category: "推荐",
    price: "26",
    cover: "/images/market-products/mk-007-main.jpg",
    detailImages: [
      "/images/market-products/mk-007-main.jpg",
      "/images/market-products/mk-007-detail.jpg",
    ],
    description:
      "《山海经》中，食梦之兽以噩梦为食，护人安寝。\n今大逸化身为软萌眼罩，承上古食梦之能，为你吞尽暗夜纷扰。\n轻覆双眼，便是一方无扰天地，内置冰袋可凉可温，驱散疲惫与烦忧。\n从此长夜漫漫，有瑞兽为你守门，噩梦不入，好梦常留，每一夜都能酣然入梦。",
  },
  {
    id: "mk-008",
    name: "山海经大逸玩偶NFC系列",
    category: "推荐",
    price: "379",
    cover: "/images/market-products/mk-008.jpg",
    detailImages: ["/images/market-products/mk-008.jpg"],
    description:
      "《山海经》中，食梦之兽大逸，以清梦为食，以安寝为职，护人一夜无扰。\n今瑞兽化软萌玩偶，藏NFC灵芯于身，将千年护梦之力凝于掌心。\n轻触间，便可唤醒它的专属祝语，让山海的温柔守护，跨越古今而来。\n抱它在怀，既是软绒暖意，也是跨越时空的安心陪伴，夜夜安睡，好梦无忧。",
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


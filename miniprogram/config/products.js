/**
 * 商品列表 — 开发者维护封面、详情图与文案；图片规则同 gallery.js
 *
 * @typedef {{ id: string, name: string, price: string, cover: string, summary: string, detailImages: string[], detailParagraphs: string[] }} ProductItem
 */

/** @type {ProductItem[]} */
const PRODUCTS = [
  {
    id: "sku-demo-1",
    name: "山海经主题手办·示例",
    price: "¥199",
    cover: "",
    summary: "替换为真实商品简介；点击进入详情页查看多图与说明。",
    detailImages: [],
    detailParagraphs: [
      "第一段：材质、尺寸、发货说明等。",
      "第二段：售后与客服方式。",
    ],
  },
  {
    id: "sku-demo-2",
    name: "神兽徽章套装·示例",
    price: "¥59",
    cover: "",
    summary: "detailImages 可填多张图路径，用于详情页轮播或列表展示。",
    detailImages: [],
    detailParagraphs: ["详情文案支持多段。"],
  },
];

function getProductById(id) {
  return PRODUCTS.find((p) => p.id === id) || null;
}

module.exports = {
  PRODUCTS,
  getProductById,
};

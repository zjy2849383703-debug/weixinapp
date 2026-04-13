/**
 * 山海玩偶 / 展品图鉴 — 开发者可替换为云存储 fileID 或已配置合法域名下的 https 图链。
 * 本地图请放在 miniprogram/images/gallery/ 下，例如 image: "/images/gallery/feifei-doll.png"
 *
 * @typedef {{ id: string, title: string, image: string, caption: string }} GalleryItem
 */

/** @type {GalleryItem[]} */
const GALLERY_ITEMS = [
  {
    id: "sample-1",
    title: "朏朏·示例位",
    image: "",
    caption: "在此配置玩偶实拍图路径；留空则显示占位图。",
  },
  {
    id: "sample-2",
    title: "大逸·示例位",
    image: "",
    caption: "支持云文件 ID：cloud://环境id.xxx/xxx.png",
  },
  {
    id: "sample-3",
    title: "帝江·示例位",
    image: "",
    caption: "多图可先放一张封面，后续可扩展为轮播。",
  },
];

module.exports = {
  GALLERY_ITEMS,
};

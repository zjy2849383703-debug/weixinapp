/**
 * 宠物入口对话页全屏背景（与 beastId 对应）
 * 图一·大逸 taotie / 图二·冉遗鱼 ranyiyu / 图三·相柳 xiangliu
 */
const PET_CHAT_BG_BY_BEAST = {
  taotie: "/pkgPet/images/pet-chat/bg-taotie.png",
  ranyiyu: "/pkgPet/images/pet-chat/bg-ranyiyu.png",
  xiangliu: "/pkgPet/images/pet-chat/bg-xiangliu.png",
};

function getPetChatBackground(beastId) {
  if (!beastId) return "";
  return PET_CHAT_BG_BY_BEAST[String(beastId)] || "";
}

module.exports = {
  PET_CHAT_BG_BY_BEAST,
  getPetChatBackground,
};

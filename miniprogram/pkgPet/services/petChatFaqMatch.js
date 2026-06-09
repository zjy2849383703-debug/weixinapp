/**
 * 神兽对话固定问答匹配：用户输入命中关键词组时返回预设回复
 */
const { PET_CHAT_FAQ } = require("../config/petChatFaq");

/** 归一化用户输入，便于模糊匹配 */
function normalize(text) {
  return String(text || "")
    .replace(/\s+/g, "")
    .replace(
      /[，。！？、；：""''【】（）\?\!,\.;:'"\[\]()~～·…—\-]/g,
      ""
    )
    .toLowerCase();
}

/**
 * 判断一条 FAQ 是否命中（triggers 中任一组关键词全部包含即命中）
 * @param {string} normUser
 * @param {{ triggers: string[][], answer: string }} item
 */
function matchesItem(normUser, item) {
  const groups = item.triggers || [];
  return groups.some((group) =>
    group.every((kw) => normUser.includes(normalize(kw)))
  );
}

/**
 * @param {string} beastId 神兽 id（taotie / ranyiyu / xiangliu）
 * @param {string} userText 用户输入
 * @returns {string|null} 命中则返回固定回复，否则 null
 */
function matchPetChatFaq(beastId, userText) {
  const list = PET_CHAT_FAQ[beastId];
  if (!list || !list.length) return null;
  const norm = normalize(userText);
  if (!norm) return null;
  for (let i = 0; i < list.length; i++) {
    if (matchesItem(norm, list[i])) {
      return list[i].answer;
    }
  }
  return null;
}

module.exports = {
  matchPetChatFaq,
  normalize,
};

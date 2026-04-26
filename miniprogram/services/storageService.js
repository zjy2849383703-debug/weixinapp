const { BEAST_LIST } = require("../config/beasts");

const STORAGE_KEY = "SHJ_SAVE_V2";
const LEGACY_KEY = "SHJ_SAVE_V1";
const MESSAGE_CAP = 80;

function emptyBeastSave() {
  return {
    messages: [],
  };
}

function getDefaultSave() {
  const beasts = {};
  BEAST_LIST.forEach((b) => {
    beasts[b.id] = emptyBeastSave();
  });
  return {
    version: 2,
    activeBeastId: BEAST_LIST[0].id,
    beasts,
  };
}

function migrateLegacyToV2(raw) {
  const beasts = {};
  BEAST_LIST.forEach((b) => {
    const old = raw.beasts && raw.beasts[b.id];
    beasts[b.id] = {
      messages: (old && old.messages) || [],
    };
  });
  return {
    version: 2,
    activeBeastId: raw.activeBeastId || BEAST_LIST[0].id,
    beasts,
  };
}

function loadSave() {
  try {
    let raw = wx.getStorageSync(STORAGE_KEY);
    if (raw && raw.version === 2 && raw.beasts) {
      BEAST_LIST.forEach((b) => {
        if (!raw.beasts[b.id]) {
          raw.beasts[b.id] = emptyBeastSave();
        }
      });
      return raw;
    }
    const legacy = wx.getStorageSync(LEGACY_KEY);
    if (legacy && legacy.beasts) {
      raw = migrateLegacyToV2(legacy);
      wx.removeStorageSync(LEGACY_KEY);
      saveSave(raw);
      return raw;
    }
    if (raw && raw.version === 1 && raw.beasts) {
      raw = migrateLegacyToV2(raw);
      saveSave(raw);
      return raw;
    }
  } catch (e) {
    console.warn("loadSave", e);
  }
  return getDefaultSave();
}

function saveSave(data) {
  try {
    wx.setStorageSync(STORAGE_KEY, data);
  } catch (e) {
    console.error("saveSave", e);
    wx.showToast({ title: "存储失败", icon: "none" });
  }
}

function setActiveBeastId(beastId) {
  const save = loadSave();
  save.activeBeastId = beastId;
  saveSave(save);
}

function trimMessages(messages) {
  if (!messages || messages.length <= MESSAGE_CAP) return messages;
  return messages.slice(messages.length - MESSAGE_CAP);
}

/**
 * @param {string} beastId
 * @param {(save: object) => void} mutator
 */
function updateBeast(beastId, mutator) {
  const save = loadSave();
  if (!save.beasts[beastId]) {
    save.beasts[beastId] = emptyBeastSave();
  }
  mutator(save.beasts[beastId]);
  save.beasts[beastId].messages = trimMessages(
    save.beasts[beastId].messages || []
  );
  saveSave(save);
  return save;
}

function getBeastSave(beastId) {
  const save = loadSave();
  return save.beasts[beastId] || emptyBeastSave();
}

function resetAllChats() {
  const fresh = getDefaultSave();
  saveSave(fresh);
  try {
    wx.removeStorageSync(LEGACY_KEY);
  } catch (e) {
    console.warn("remove legacy save", e);
  }
  return fresh;
}

module.exports = {
  STORAGE_KEY,
  loadSave,
  saveSave,
  getDefaultSave,
  setActiveBeastId,
  updateBeast,
  getBeastSave,
  trimMessages,
  resetAllChats,
};

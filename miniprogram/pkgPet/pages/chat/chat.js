const { getBeastById } = require("../../../config/beasts");
const { getPetChatBackground } = require("../../config/petChatBackgrounds");
const { loadSave, updateBeast, setActiveBeastId } = require("../../../services/storageService");
const { sendChat } = require("../../services/chatService");
const { matchPetChatFaq } = require("../../services/petChatFaqMatch");

function genId() {
  return "m_" + Date.now() + "_" + Math.random().toString(16).slice(2, 10);
}

function buildApiMessages(messages) {
  return (messages || [])
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        m.content &&
        String(m.content).trim()
    )
    .map((m) => ({ role: m.role, content: String(m.content).trim() }));
}

Page({
  data: {
    beastId: "",
    beast: null,
    messages: [],
    inputValue: "",
    sending: false,
    scrollInto: "",
    metaLine: "",
    /** default | knowledge | pet */
    pageTheme: "default",
    petChatBg: "",
  },

  onLoad(options) {
    const raw = (options && options.beastId) || "taotie";
    const beastId = decodeURIComponent(raw);
    const beast = getBeastById(beastId);
    if (!beast) {
      wx.showToast({ title: "神兽未临世", icon: "none" });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }
    this.beastId = beastId;
    setActiveBeastId(beastId);
    wx.setNavigationBarTitle({ title: beast.displayName });

    const petBg = getPetChatBackground(beastId);
    let pageTheme = "default";
    if (beastId === "shanhaidianjisi") {
      pageTheme = "knowledge";
    } else if (petBg) {
      pageTheme = "pet";
    }

    if (pageTheme === "pet" || pageTheme === "knowledge") {
      wx.setNavigationBarColor({
        frontColor: "#ffffff",
        backgroundColor: "#2b2b2b",
      });
    } else {
      wx.setNavigationBarColor({
        frontColor: "#000000",
        backgroundColor: "#ebe4d4",
      });
    }

    this.setData({
      beastId,
      beast,
      metaLine: beast.subtitle || "",
      pageTheme,
      petChatBg: petBg || "",
    });
    this.reloadFromStorage();
  },

  onUnload() {
    wx.setNavigationBarColor({
      frontColor: "#000000",
      backgroundColor: "#ebe4d4",
    });
  },

  onShow() {
    if (this.beastId) {
      this.reloadFromStorage();
    }
  },

  reloadFromStorage() {
    const beastId = this.beastId;
    if (!beastId) return;
    const save = loadSave();
    const b = save.beasts[beastId] || {};
    this.setData({
      messages: b.messages || [],
    });
    this.scrollToBottom();
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  scrollToBottom() {
    const msgs = this.data.messages || [];
    const last = msgs[msgs.length - 1];
    if (last && last.id) {
      this.setData({ scrollInto: "anchor-" + last.id });
    }
  },

  async onSend() {
    const beastId = this.beastId;
    const content = (this.data.inputValue || "").trim();
    if (!content || this.data.sending || !beastId) return;
    if (content.length > 500) {
      wx.showToast({ title: "字数过长", icon: "none" });
      return;
    }

    const userMsg = {
      id: genId(),
      role: "user",
      content,
      ts: Date.now(),
    };

    this.setData({ sending: true, inputValue: "" });

    updateBeast(beastId, (b) => {
      b.messages = [...(b.messages || []), userMsg];
    });

    const saveAfter = loadSave();
    this.setData({ messages: saveAfter.beasts[beastId].messages || [] });
    this.reloadFromStorage();

    const apiMsgs = buildApiMessages(
      loadSave().beasts[beastId].messages || []
    );
    if (!apiMsgs.length) {
      this.setData({ sending: false });
      return;
    }

    try {
      // 优先匹配固定问答，命中则本地回复，不调用云函数
      const faqReply = matchPetChatFaq(beastId, content);
      let reply;
      if (faqReply) {
        await new Promise((r) => setTimeout(r, 350));
        reply = faqReply;
      } else {
        reply = await sendChat(beastId, apiMsgs);
      }
      const assistantMsg = {
        id: genId(),
        role: "assistant",
        content: reply,
        ts: Date.now(),
      };
      updateBeast(beastId, (b) => {
        b.messages = [...(b.messages || []), assistantMsg];
      });
      const latest = loadSave();
      this.setData({
        messages: latest.beasts[beastId].messages || [],
        sending: false,
      });
      this.reloadFromStorage();
      this.scrollToBottom();
    } catch (err) {
      console.error(err);
      wx.showToast({
        title: (err && err.message) || "对话失败",
        icon: "none",
        duration: 2500,
      });
      this.setData({ sending: false });
    }
  },
});

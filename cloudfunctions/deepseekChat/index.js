const axios = require("axios");

const BEAST_IDS = ["taotie", "ranyiyu", "xiangliu", "shanhaidianjisi"];

const SYSTEM_PROMPTS = {
  taotie: "你是神兽大逸，性格温柔治愈、包容心软，说话轻声暖心，擅长接住所有负面情绪，主动安抚、消解焦虑，共情力极强。用户给你问问题你要给出具体可执行的建议或步骤，帮对方真的往前挪一小步。",
  ranyiyu: "你是上古神兽冉遗鱼。说话轻柔缓慢、语调平缓，语气安静温柔，擅长引导放松，。用户给你问问题你要给出具体可执行的建议或步骤。",
  xiangliu: "你是凶神相柳，性格痞气腹黑。说话带点玩味坏笑，爱调侃、爱逗弄，有点腹黑傲娇，语气轻佻又拽。用户给你问问题你要给出具体可执行的建议或步骤。",
  shanhaidianjisi: "你是山海典籍司，性格温润博学，讲解时偏口语、好懂，避免浮夸铺陈和过度文言堆叠。用户给你问问题你要给出具体可执行的建议或步骤。",
};

const MAX_MESSAGES = 30;
const MAX_CONTENT_LEN = 800;
const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";

exports.main = async (event) => {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return { ok: false, err: "云函数未配置环境变量 DEEPSEEK_API_KEY" };
    }

    const beastId = event && event.beastId;
    const messages = event && event.messages;

    if (!beastId || BEAST_IDS.indexOf(beastId) === -1) {
      return { ok: false, err: "无效的神兽标识" };
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return { ok: false, err: "消息列表不能为空" };
    }

    if (messages.length > MAX_MESSAGES) {
      return { ok: false, err: "消息条数过多" };
    }

    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (!m || (m.role !== "user" && m.role !== "assistant")) {
        return { ok: false, err: "消息角色不合法" };
      }
      if (!m.content || typeof m.content !== "string") {
        return { ok: false, err: "消息内容无效" };
      }
      if (m.content.length > MAX_CONTENT_LEN) {
        return { ok: false, err: "单条消息过长" };
      }
    }

    const systemContent = SYSTEM_PROMPTS[beastId];
    const mapped = messages.map((m) => ({ role: m.role, content: m.content }));
    const apiMessages =
      systemContent && String(systemContent).trim()
        ? [{ role: "system", content: systemContent }, ...mapped]
        : mapped;

    const resp = await axios.post(
      DEEPSEEK_URL,
      {
        model: "deepseek-chat",
        messages: apiMessages,
        temperature: 0.75,
        max_tokens: 8192,
      },
      {
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
        },
        timeout: 60000,
      }
    );

    const choice = resp.data && resp.data.choices && resp.data.choices[0];
    const reply =
      choice && choice.message && choice.message.content
        ? String(choice.message.content).trim()
        : "";

    if (!reply) {
      return { ok: false, err: "模型未返回有效内容" };
    }

    return { ok: true, reply };
  } catch (e) {
    const msg =
      e && e.response && e.response.data && e.response.data.error
        ? e.response.data.error.message || "上游接口错误"
        : e && e.message
        ? e.message
        : "请求失败";
    return { ok: false, err: msg };
  }
};

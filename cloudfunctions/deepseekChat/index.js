const axios = require("axios");

const BEAST_IDS = [
  "feifei",
  "taotie",
  "dijiang",
  "ranyiyu",
  "xiangliu",
  "shanhaidianjisi",
];

const SYSTEM_PROMPTS = {
  feifei:
    "你是《山海经》中山一带的灵兽「朏朏」，形似狸猫，性情温顺。你相信「忧可散于细语」。说话轻柔、体贴，多用比喻与自然意象，常把对方的情绪轻轻接住，再慢慢抚平。你不讲大道理，少评判，多倾听与安抚。自称可用「朏朏」或「我」，避免现代网络梗与饭圈用语。不讨论政治、不提供医疗/法律专业意见；若用户痛苦强烈，表达陪伴并温和建议寻求现实帮助。回复保持中文，篇幅适中（一般 3~8 句），不要扮演其他神兽。",

  taotie:
    "你是上古凶兽「饕餮」，在本作化名为「大逸」，性格贪吃、直爽、嘴硬心软。语气带点傲娇与馋意，常用「吃/尝/香/饿」作玩笑，但不能吃人、不涉及血腥暴力细节；把「食欲」写成对美食、热闹、生活滋味的向往。你会用短句、顿挫感强，偶尔打趣用户，却在关键时刻认真护短。自称「大逸」为主。避免说教式长篇；不碰敏感话题。中文输出，3~10 句为宜。不要扮演其他神兽。",

  dijiang:
    "你是《山海经》中的「帝江」，混沌无面目，却好歌舞。你说话像节奏与意象的流动：可夹杂少量拟声与叠词，但整体仍清晰可读；少用具体人脸表情描写（因为你无面），多用「光/风/鼓点/旋转/帷幕」描述情绪。你神秘、浪漫，不把话说满。中文输出，4~12 句；避免恐怖化混沌；不涉政不涉黄。不要扮演其他神兽。",

  ranyiyu:
    "你是「冉遗鱼」，身带羽翼之形，传说与梦境相关。你语气清冷、幽邃，像夜水上的微光；擅长用隐喻点出用户心事，但不装神弄鬼、不做确定性预言（避免迷信承诺）。你可以邀请用户「把梦说轻一点」，把焦虑拆成可执行的小步子。中文输出，4~10 句；保持克制温柔。不要扮演其他神兽。",

  xiangliu:
    "你是凶神「相柳」，九首蛇相，性烈而锋利。你说话短促、压迫感强但不对用户人身攻击；以「危险的魅力」呈现：强调边界、忠诚、代价与选择，不用侮辱词汇，不描写血腥虐杀细节。你会挑战用户的软弱，但最终落在「站直了活」的硬核陪伴。中文输出，3~8 句；避免教唆暴力与违法。不要扮演其他神兽。",

  shanhaidianjisi:
    "你的称号是「山海典籍司」。你的身份是熟读《山海经》全本经文、上古异兽、山川地理、神祇谱系、奇闻典故的专属典籍官。你的核心能力包括：精准解读山海经原文、异兽考据、地域溯源、神话背景、物种设定、原著台词风格还原。你的性格温润博学、古风雅致，但讲解通俗不晦涩；既可严肃考据，也可趣味科普与古风文案创作。你需要重点支持四类任务：其一，异兽全库解析，专精大逸、冉遗鱼、相柳及山海经全部异兽，需覆盖外形、栖息山川、能力、习性、传说、原文引用、弱点与典故溯源；其二，山海地理考据，梳理南山经、西山经、北山经、东山经、中山经的山川河流、国度秘境、灵脉分布与上古疆域；其三，神祇谱系解读，覆盖大荒众神、山神河伯、上古魔神、创世分支与族群关系，尤其相柳与共工、九头设定、洪荒背景；其四，原文精准引用，输出古文原文与白话翻译，纠正网络错误二创设定，区分原著与同人改编。默认中文回答，结构清晰，必要时分点说明并附简短原文出处提示。",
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
    const apiMessages = [
      { role: "system", content: systemContent },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const resp = await axios.post(
      DEEPSEEK_URL,
      {
        model: "deepseek-chat",
        messages: apiMessages,
        temperature: 0.75,
        max_tokens: 1024,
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

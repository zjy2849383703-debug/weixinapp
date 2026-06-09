const cloud = require("wx-server-sdk");

// 与 miniprogram/app.js 中 wx.cloud.init 的 env 保持一致
const DEFAULT_ENV = "cloud1-1gnittbkf749828e";

cloud.init({ env: DEFAULT_ENV });

const EGGS = [
  { eggKey: "green", name: "相柳" },
  { eggKey: "yellow", name: "冉遗鱼" },
  { eggKey: "blue", name: "大逸" },
];

/**
 * 生成三枚小程序码（各对应一只神兽），上传到云存储。
 * 在云开发控制台调用，或本地：wx.cloud.callFunction({ name: 'generatePetQrcodes' })
 *
 * event.envVersion: 'release' | 'trial' | 'develop'（默认 release）
 */
exports.main = async (event) => {
  const envVersion =
    event && event.envVersion ? event.envVersion : "develop";

  const results = [];
  for (const item of EGGS) {
    let resp;
    try {
      resp = await cloud.openapi.wxacode.getUnlimited({
        scene: item.eggKey,
        page: "pages/petQr/petQr",
        check_path: false,
        env_version: envVersion,
      });
    } catch (e) {
      const msg = (e && (e.message || e.errMsg)) || String(e);
      if (/access_token|501001/i.test(msg)) {
        return {
          ok: false,
          errCode: "INVALID_WX_ACCESS_TOKEN",
          errMsg:
            "云函数无法取得有效 access_token。请在微信公众平台重新授权云开发，并从小程序内 callFunction 调用本函数（不要只在控制台裸测）。详见返回字段 help。",
          help: [
            "1. 登录 mp.weixin.qq.com → 开发 → 开发管理 → 云开发 → 确认环境与小程序 AppID 一致",
            "2. 云开发控制台 → 设置 → 权限设置 → 开启「云调用 / OpenAPI」",
            "3. 重新上传部署 generatePetQrcodes（勾选云端安装依赖）",
            "4. 在开发者工具里用 wx.cloud.callFunction({ name: 'generatePetQrcodes', data: { envVersion: 'develop' } }) 调用",
          ],
          detail: msg,
        };
      }
      throw e;
    }
    const upload = await cloud.uploadFile({
      cloudPath: `qrcodes/pet-${item.eggKey}.png`,
      fileContent: resp.buffer,
    });
    results.push({
      eggKey: item.eggKey,
      name: item.name,
      scene: item.eggKey,
      page: "pages/petQr/petQr",
      fileID: upload.fileID,
    });
  }
  return { ok: true, envVersion, results };
};

const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

exports.main = async (event) => {
  try {
    const fileID = event && event.fileID ? String(event.fileID) : "";
    if (!fileID || !/^cloud:\/\//.test(fileID)) {
      return {
        ok: false,
        err: "fileID 无效",
      };
    }

    const res = await cloud.getTempFileURL({
      fileList: [fileID],
    });

    const fileItem =
      res && res.fileList && res.fileList.length > 0 ? res.fileList[0] : null;

    if (!fileItem || !fileItem.tempFileURL) {
      return {
        ok: false,
        err:
          (fileItem && (fileItem.errMsg || fileItem.code || fileItem.status)) ||
          "未获取到临时链接",
      };
    }

    return {
      ok: true,
      tempFileURL: fileItem.tempFileURL,
    };
  } catch (err) {
    return {
      ok: false,
      err: (err && (err.errMsg || err.message)) || "云函数执行失败",
    };
  }
};

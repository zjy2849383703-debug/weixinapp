const ROLE_LIST = [
  { id: "taotie", name: "大逸", line: "别点我啦~" },
  { id: "ranyiyu", name: "冉遗鱼", line: "痒死了！" },
  { id: "xiangliu", name: "相柳", line: "再碰一下试试？" }
];

Page({
  data: {
    currentRoleIndex: 0,
    currentRoleName: "大逸",
    currentRoleId: "taotie",
    currentLine: "别点我啦~",
    shakeScene: false,
    showDialog: false,
    dialogText: ""
  },

  onShow() {
    // 该页已从 tabBar 下线，误入时自动回到新的宠物 tab 页。
    wx.switchTab({
      url: "/pages/petCards/petCards"
    });
  },

  onTapCharacter() {
    const role = ROLE_LIST[this.data.currentRoleIndex];
    this.setData({
      shakeScene: true,
      showDialog: true,
      currentRoleName: role.name,
      currentRoleId: role.id,
      currentLine: role.line,
      dialogText: role.line
    });
    setTimeout(() => {
      this.setData({ shakeScene: false });
    }, 320);
  },

  onCloseDialog() {
    this.setData({ showDialog: false });
  },

  onPanelTap() {},

  onSwitchRole() {
    const next = (this.data.currentRoleIndex + 1) % ROLE_LIST.length;
    const role = ROLE_LIST[next];
    this.setData({
      currentRoleIndex: next,
      currentRoleName: role.name,
      currentRoleId: role.id,
      currentLine: role.line,
      dialogText: role.line
    });
  },

  onTapChat() {
    wx.navigateTo({
      url: `/pages/chat/chat?beastId=${encodeURIComponent(this.data.currentRoleId)}`
    });
  }
});

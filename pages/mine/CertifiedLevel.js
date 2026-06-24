const { getAuthResult } = require('../../api/index');

Page({
  data: {
    has_auth: false,
  },
  onShow() {
    this.refresh();
  },
  async refresh() {
    const res = (await getAuthResult()) || {};
    this.setData({ has_auth: !!res.has_auth });
  },
  goPrimary() {
    if (this.data.has_auth) {
      my.showToast({ type: 'none', content: '您已经完成初级认证' });
      return;
    }
    my.navigateTo({ url: '/pages/mine/Certified' });
  },
  submitAdvanced() {
    if (!this.data.has_auth) {
      my.showToast({ type: 'none', content: '请先完成初级认证' });
      return;
    }
    my.alert({
      title: '提示',
      content: '高级认证需在支付宝端完成，请联系后台开通认证跳转后再接入。',
    });
  },
});

const { defaultAgreementText, transfor, userProtcol } = require('../../utils/agreement');

Page({
  data: {
    title: '用户服务协议',
    text: '',
  },

  onLoad(query) {
    const type = Number((query && query.type) || 1);
    let title = '用户服务协议';
    let text = defaultAgreementText;
    if (type === 2) {
      title = '充值卡转让服务协议';
      text = transfor;
    } else if (type === 3) {
      title = '用户隐私协议';
      text = userProtcol;
    }
    this.setData({ title, text });
    my.setNavigationBar({ title });
  },
});

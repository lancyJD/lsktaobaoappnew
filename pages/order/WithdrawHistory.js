const { getWithdrawalHistory } = require('../../api/index');

Page({
  data: {
    list: [],
    statusMap: {
      pending: '处理中',
      success: '成功',
      failed: '失败',
      trading: '转账中',
    },
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    const data = await getWithdrawalHistory();
    this.setData({ list: Array.isArray(data) ? data : ((data && data.list) || []) });
  },
});

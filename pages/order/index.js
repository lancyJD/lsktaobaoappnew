const { getOrders } = require('../../api/index');

Page({
  data: {
    role: '',
    tabList: [
      { label: '全部', status: '' },
      { label: '待填单', status: 'pending' },
      { label: '待审核', status: 'confirming' },
      { label: '成功', status: 'success' },
      { label: '失败', status: 'failed' },
      { label: '已关闭', status: 'close' },
    ],
    selectTab: '全部',
    orderList: [],
    statusMap: {
      pending: '待填单',
      confirming: '待审核',
      success: '成功',
      failed: '失败',
      close: '已关闭',
    },
  },

  onShow() {
    let role = '';
    try {
      role = my.getStorageSync({ key: 'userRole' }).data || '';
    } catch (e) {}
    this.setData({ role });
    this.loadOrders('');
  },

  onSwitchTab(e) {
    const { status, label } = e.currentTarget.dataset;
    this.setData({ selectTab: label });
    this.loadOrders(status);
  },

  async loadOrders(status) {
    const token = my.getStorageSync({ key: 'loginToken' }).data;
    if (!token) {
      this.setData({ orderList: [] });
      return;
    }

    try {
      const data = await getOrders(status);
      const rows = Array.isArray(data) ? data : ((data && data.list) || []);
      this.setData({ orderList: rows });
    } catch (err) {
      this.setData({ orderList: [] });
    }
  },

  toDetail(e) {
    const order = e.currentTarget.dataset.order;
    my.navigateTo({
      url: `/pages/order/TransferInfo?orderNumber=${order}`,
    });
  },

  onShareAppMessage(options) {
    // 仅商户可以分享订单
    if (this.data.role !== 'merchant') return null;
    if (options.from === 'button') {
      const item = options.target.dataset.item;
      return {
        title: `分享订单: ${item.name || '卡券'} (面值${item.face || 0})`,
        path: `/pages/order/TransferInfo?orderNumber=${item.order_number}`,
      };
    }
    return {
      title: '乐收卡 - 订单分享',
      path: '/pages/shop/index_nav',
    };
  },
});

const { getOrderInfo, confirmOrder, getUserInfo } = require('../../api/index');

Page({
  data: {
    role: '',
    isLogin: false,
    loading: true,
    orderNumber: '',
    orderInfo: null,
    orderStatus: '',
    confirming: false,
    selectedStatusMap: {}, // 记录每张卡选择的状态
    cards: [],
    statusMap: {
      pending: '待提交卡密',
      confirming: '待审核',
      success: '成功',
      failed: '失败',
      close: '已关闭',
    },
  },
  async onLoad(query) {
    this.setData({ orderNumber: query.orderNumber || '', loading: true });
    
    let token = '';
    try {
      token = my.getStorageSync({ key: 'loginToken' }).data || '';
    } catch (e) {}
    
    if (!token) {
      this.setData({ isLogin: false, loading: false });
      return;
    }
    
    this.setData({ isLogin: true });
    
    let role = '';
    try {
      role = my.getStorageSync({ key: 'userRole' }).data;
    } catch (e) {}
    
    if (!role) {
      try {
        const user = await getUserInfo();
        role = user.role || 'client';
        my.setStorageSync({ key: 'userRole', data: role });
      } catch (e) {
        role = 'client';
      }
    }
    
    this.setData({ role });
    await this.loadData();
  },
  async loadData() {
    if (!this.data.orderNumber) {
      this.setData({ loading: false });
      return;
    }
    try {
      const res = await getOrderInfo(this.data.orderNumber);
      let cards = [];
      let orderInfo = null;
      let status = '';
      if (Array.isArray(res)) {
        cards = res;
      } else if (res) {
        cards = res.cards || [];
        status = res.status || '';
        orderInfo = res;
      }
      this.setData({
        orderInfo,
        orderStatus: status,
        cards,
        selectedStatusMap: {},
        loading: false,
      });
    } catch (e) {
      console.error(e);
      this.setData({ cards: [], orderStatus: '', orderInfo: null, loading: false });
    }
  },
  goLogin() {
    my.navigateTo({ url: '/pages/mine/Login' });
  },
  goSubmitCards() {
    my.switchTab({ url: '/pages/shop/index_nav' });
  },
  onSelectStatus(e) {
    const id = String((e.currentTarget.dataset && e.currentTarget.dataset.id) || '').trim();
    const status = String((e.currentTarget.dataset && e.currentTarget.dataset.status) || '').trim();
    if (!id || !['success', 'failed'].includes(status)) return;
    
    this.setData({
      [`selectedStatusMap.${id}`]: status,
    });
  },
  async submitBatchConfirm() {
    if (this.data.confirming) return;
    
    // 订单为 confirming 时，所有卡密都视为需要审核
    const confirmingCards = this.data.cards;
    if (confirmingCards.length === 0) {
      my.showToast({ type: 'none', content: '没有需要审核的卡密' });
      return;
    }

    // 检查是否所有卡片都选择了状态
    const { selectedStatusMap } = this.data;
    const missing = confirmingCards.some(c => !selectedStatusMap[c.id]);
    if (missing) {
      my.showToast({ type: 'none', content: '请对所有卡密选择有效或无效' });
      return;
    }

    const payloadCards = confirmingCards.map(c => ({
      id: c.id,
      status: selectedStatusMap[c.id],
    }));

    this.setData({ confirming: true });
    try {
      await confirmOrder({
        order_number: this.data.orderNumber,
        cards: payloadCards,
      });
      my.showToast({ type: 'success', content: '批量审核成功' });
      await this.loadData();
    } finally {
      this.setData({ confirming: false });
    }
  },
});

const {
  createOrder,
  getOrders,
  getOrderInfo,
  getUserInfo,
  submitCards,
} = require('../../api/index');

const STATUS_MAP = {
  pending: '待提交卡密',
  submitted: '待审核',
  reviewing: '审核中',
  rejected: '已驳回',
  success: '已完成',
  cancel: '已取消',
};

const BATCH_TIPS = '请输入卡号 卡密，一行一张，空格分隔。卡号选填';

Page({
  data: {
    role: 'merchant',
    isLogin: false,
    submitLoading: false,

    // 商家
    form: {
      product_type: '',
      product_name: '',
      face: '',
      price: '',
      num: '',
      phone: '',
    },
    totalAmount: '0.00',

    // 客户
    clientOrders: [],
    clientOrderOptions: [],
    clientOrderIndex: 0,
    selectedOrder: null,
    selectedOrderLabel: '',
    submitMode: 1, // 1=单张  2=批量
    clientForm: {
      number: '',
      secret: '',
      batch: '',
    },

    statusMap: STATUS_MAP,
    batchTips: BATCH_TIPS,
  },

  onLoad() {
    this.refreshFromStorage();
  },

  async onShow() {
    const token = this.getToken();
    this.setData({ isLogin: !!token });
    if (!token) {
      my.showToast({ type: 'none', content: '请先登录' });
      setTimeout(() => {
        my.navigateTo({ url: '/pages/mine/Login' });
      }, 300);
      return;
    }
    await this.guardRole();
    if (this.data.role === 'merchant') {
      this.refreshFromStorage();
    } else {
      this.loadClientOrders();
    }
  },

  getToken() {
    try {
      return my.getStorageSync({ key: 'loginToken' }).data || '';
    } catch (e) {
      return '';
    }
  },

  async guardRole() {
    let role = '';
    try {
      role = my.getStorageSync({ key: 'userRole' }).data || '';
    } catch (e) {}
    if (!role) {
      try {
        const user = await getUserInfo();
        role = (user && user.role) || 'merchant';
        my.setStorageSync({ key: 'userRole', data: role });
      } catch (e) {
        role = 'merchant';
      }
    }
    this.setData({ role });
  },

  refreshFromStorage() {
    let spuCode = '';
    let productCode = '';
    let productName = '';
    try {
      spuCode = my.getStorageSync({ key: 'indexSpuCode' }).data || '';
    } catch (e) {}
    try {
      productCode = my.getStorageSync({ key: 'indexCode' }).data || '';
    } catch (e) {}
    try {
      productName = my.getStorageSync({ key: 'indexName' }).data || '';
    } catch (e) {}
    const product_type = spuCode || productCode;
    if (product_type) {
      this.setData({
        form: {
          ...this.data.form,
          product_type,
          product_name: productName || product_type,
        },
      });
    }
  },

  toLogin() {
    my.navigateTo({ url: '/pages/mine/Login' });
  },

  // ====== 卡券类型：跳搜索 ======
  chooseProduct() {
    // eslint-disable-next-line no-console
    console.log('[index_nav] chooseProduct tapped');
    my.showToast({ type: 'none', content: '正在跳转...', duration: 800 });
    my.navigateTo({
      url: '/pages/home/search?from=create-order',
      success: () => {
        // eslint-disable-next-line no-console
        console.log('[index_nav] navigateTo search success');
      },
      fail: (err) => {
        // eslint-disable-next-line no-console
        console.error('[index_nav] navigateTo search failed:', err);
        my.alert({
          title: '跳转失败',
          content: (err && (err.errorMessage || err.message)) || '未知错误',
        });
      },
    });
  },

  // ====== 商家 表单 ======
  onFaceInput(e) {
    this.updateForm('face', e.detail.value);
  },
  onPriceInput(e) {
    this.updateForm('price', e.detail.value);
  },
  onNumInput(e) {
    this.updateForm('num', e.detail.value);
  },
  onPhoneInput(e) {
    this.updateForm('phone', e.detail.value);
  },

  updateForm(key, value) {
    const form = { ...this.data.form, [key]: value };
    this.setData({ form, totalAmount: this.calcTotal(form) });
  },

  calcTotal(form) {
    const price = Number(form.price || 0);
    const num = Number(form.num || 0);
    if (!price || !num) return '0.00';
    return (price * num).toFixed(2);
  },

  validateMerchant(form) {
    if (!form.product_type) return '请选择卡券类型';
    if (!form.face) return '请输入面值';
    if (!/^[1-9]\d*$/.test(String(form.face))) return '面值必须是正整数';
    if (!form.price) return '请输入单价';
    if (!/^\d+(\.\d{1,2})?$/.test(String(form.price)) || Number(form.price) <= 0) {
      return '单价格式不正确，最多保留2位小数';
    }
    if (Number(form.price) >= Number(form.face)) return '单价必须小于面值';
    if (!form.num) return '请输入数量';
    if (!/^[1-9]\d*$/.test(String(form.num))) return '数量必须是正整数';
    if (!/^1\d{10}$/.test(String(form.phone))) return '请输入正确的卖家手机号';
    return '';
  },

  async onSubmit() {
    if (this.data.submitLoading) return;
    if (!this.getToken()) {
      my.showToast({ type: 'none', content: '请先登录' });
      return;
    }
    const err = this.validateMerchant(this.data.form);
    if (err) {
      my.showToast({ type: 'none', content: err });
      return;
    }
    this.setData({ submitLoading: true });
    try {
      const res = await createOrder({
        product_type: this.data.form.product_type,
        face: Number(this.data.form.face),
        price: Number(this.data.form.price),
        num: Number(this.data.form.num),
        phone: this.data.form.phone,
      });

      const shareOrder = {
        order_number: (res && res.order_number) || '',
        product_name: this.data.form.product_name,
        face: this.data.form.face,
      };

      // 清理已选卡券缓存
      try { my.removeStorageSync({ key: 'indexCode' }); } catch (e) {}
      try { my.removeStorageSync({ key: 'indexSpuCode' }); } catch (e) {}
      try { my.removeStorageSync({ key: 'indexName' }); } catch (e) {}

      this.setData({
        form: { product_type: '', product_name: '', face: '', price: '', num: '', phone: '' },
        totalAmount: '0.00',
        shareOrder, // 暂存刚创建的订单供分享使用
      });

      my.confirm({
        title: '创建成功',
        content: `订单号：${(res && res.order_number) || ''}`,
        confirmButtonText: '分享订单',
        cancelButtonText: '查看订单',
        success: (result) => {
          if (result.confirm) {
            // 主动唤起分享面板
            if (my.showSharePanel) {
              my.showSharePanel();
            } else {
              my.showToast({ type: 'none', content: '当前客户端不支持直接唤起分享，请点击右上角分享' });
            }
          } else {
            my.switchTab({ url: '/pages/order/index' });
          }
        },
      });
    } finally {
      this.setData({ submitLoading: false });
    }
  },

  // ====== 客户：选择待填单订单 ======
  async loadClientOrders() {
    let list = [];
    try {
      const data = await getOrders('pending');
      const rows = Array.isArray(data) ? data : ((data && data.list) || []);
      list = rows.filter((i) => i.status === 'pending');
    } catch (e) {
      list = [];
    }

    const options = list.map((i) => ({
      ...i,
      label: `${i.face || '-'}面值（${i.name || '-'} / ${i.num || 0}张）`,
    }));

    let selectedOrder = list[0] || null;
    let selectedOrderLabel = (options[0] && options[0].label) || '';
    if (selectedOrder) {
      try {
        const detail = await getOrderInfo(selectedOrder.order_number);
        if (detail) {
          selectedOrder = { ...selectedOrder, ...detail };
        }
      } catch (e) {}
    }

    this.setData({
      clientOrders: list,
      clientOrderOptions: options,
      clientOrderIndex: 0,
      selectedOrder,
      selectedOrderLabel,
    });
    this.syncSubmitMode(selectedOrder);
  },

  async onClientOrderChange(e) {
    const idx = Number(e.detail.value || 0);
    let selectedOrder = this.data.clientOrders[idx] || null;
    const selectedOrderLabel =
      (this.data.clientOrderOptions[idx] && this.data.clientOrderOptions[idx].label) || '';
    if (selectedOrder) {
      try {
        const detail = await getOrderInfo(selectedOrder.order_number);
        if (detail) selectedOrder = { ...selectedOrder, ...detail };
      } catch (err) {}
    }
    this.setData({
      clientOrderIndex: idx,
      selectedOrder,
      selectedOrderLabel,
      clientForm: { number: '', secret: '', batch: '' },
    });
    this.syncSubmitMode(selectedOrder);
  },

  syncSubmitMode(order) {
    const num = Number((order && order.num) || 0);
    this.setData({
      submitMode: num > 1 ? 2 : 1,
      clientForm: { number: '', secret: '', batch: '' },
    });
  },

  changeSubmitMode(e) {
    const targetMode = Number(e.currentTarget.dataset.mode);
    const num = Number((this.data.selectedOrder && this.data.selectedOrder.num) || 0);
    if (num > 1 && targetMode === 1) {
      my.showToast({ type: 'none', content: '当前订单数量大于1，仅支持批量提交' });
      return;
    }
    if (num === 1 && targetMode === 2) {
      my.showToast({ type: 'none', content: '当前订单数量为1，仅支持单张提交' });
      return;
    }
    this.setData({ submitMode: targetMode });
  },

  onClientNoInput(e) {
    this.setData({ 'clientForm.number': e.detail.value });
  },
  onClientPwdInput(e) {
    this.setData({ 'clientForm.secret': e.detail.value });
  },
  onClientBatchInput(e) {
    this.setData({ 'clientForm.batch': e.detail.value });
  },

  buildClientCards() {
    const cards = [];
    if (this.data.submitMode === 1) {
      const pwd = String(this.data.clientForm.secret || '').trim();
      const no = String(this.data.clientForm.number || '').trim();
      if (!pwd) return { error: '请输入卡密', cards: [] };
      const row = { pwd };
      if (no) row.no = no;
      cards.push(row);
    } else {
      const lines = String(this.data.clientForm.batch || '')
        .split('\n')
        .map((i) => i.trim())
        .filter(Boolean);
      if (!lines.length) return { error: '请输入批量内容', cards: [] };
      lines.forEach((line) => {
        const parts = line.split(/\s+/);
        if (parts.length === 1) cards.push({ pwd: parts[0] });
        else if (parts.length >= 2) cards.push({ no: parts[0], pwd: parts[1] });
      });
    }

    // 去重：有卡号按卡号去重，否则按卡密去重
    const seen = new Map();
    const uniq = [];
    cards.forEach((c) => {
      const key = c.no ? `no:${c.no}` : `pwd:${c.pwd}`;
      if (!seen.has(key)) {
        seen.set(key, true);
        uniq.push(c);
      }
    });

    const expected = Number((this.data.selectedOrder && this.data.selectedOrder.num) || 0);
    if (expected && uniq.length !== expected) {
      return { error: `数量不一致，需提交${expected}张，当前${uniq.length}张`, cards: [] };
    }
    return { error: '', cards: uniq };
  },

  onSubmitCards() {
    if (this.data.submitLoading) return;
    if (!this.data.selectedOrder || !this.data.selectedOrder.order_number) {
      my.showToast({ type: 'none', content: '请先选择订单' });
      return;
    }
    const { error, cards } = this.buildClientCards();
    if (error) {
      my.showToast({ type: 'none', content: error });
      return;
    }
    my.confirm({
      title: '温馨提示',
      content: '请确认卡号卡密填写无误，提交后将不可修改，是否继续？',
      success: async ({ confirm }) => {
        if (!confirm) return;
        this.setData({ submitLoading: true });
        try {
          await submitCards({
            order_number: this.data.selectedOrder.order_number,
            cards,
          });
          my.showToast({ type: 'success', content: '提交成功' });
          await this.loadClientOrders();
        } finally {
          this.setData({ submitLoading: false });
        }
      },
    });
  },

  onShareAppMessage(options) {
    // 仅商户可以分享订单
    if (this.data.role !== 'merchant') return null;
    if (this.data.shareOrder && this.data.shareOrder.order_number) {
      const order = this.data.shareOrder;
      return {
        title: `分享订单: ${order.product_name || '卡券'} (面值${order.face || 0})`,
        path: `/pages/order/TransferInfo?orderNumber=${order.order_number}`,
      };
    }
    return {
      title: '乐收卡',
      path: '/pages/shop/index_nav',
    };
  },
});

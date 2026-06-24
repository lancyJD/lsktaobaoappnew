const { getAuthResult, getZfbInfo, getBankInfo, setAccount, bindBank } = require('../../api/index');

Page({
  data: {
    tab: 1,
    real_name: '',
    alipay: '',
    alipay2: '',
    bank_name: '',
    card_number: '',
    alipayEditable: true,
    bankEditable: true,
  },
  onShow() {
    this.loadData();
  },
  async loadData() {
    const auth = (await getAuthResult()) || {};
    const zfb = (await getZfbInfo()) || {};
    const bank = (await getBankInfo()) || {};
    const hasAlipayInfo = !!zfb.account;
    const hasBankInfo = !!(bank.bank_name || bank.card_number);
    this.setData({
      real_name: auth.real_name || '',
      alipay: zfb.account || '',
      alipay2: zfb.account || '',
      bank_name: bank.bank_name || '',
      card_number: bank.card_number || '',
      alipayEditable: !hasAlipayInfo,
      bankEditable: !hasBankInfo,
    });
  },
  switchTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.tab || 1) }); },
  onAlipayInput(e) { this.setData({ alipay: e.detail.value || '' }); },
  onAlipay2Input(e) { this.setData({ alipay2: e.detail.value || '' }); },
  onBankNameInput(e) { this.setData({ bank_name: e.detail.value || '' }); },
  onCardInput(e) { this.setData({ card_number: e.detail.value || '' }); },
  editAlipay() {
    this.setData({ alipayEditable: true, alipay: '', alipay2: '' });
  },
  editBank() {
    this.setData({ bankEditable: true, bank_name: '', card_number: '' });
  },

  async saveAlipay() {
    if (!this.data.alipayEditable) return;
    if (!this.data.alipay || this.data.alipay !== this.data.alipay2) {
      my.showToast({ type: 'none', content: '两次输入支付宝账号不一致' });
      return;
    }
    await setAccount({ account: this.data.alipay, real_name: this.data.real_name });
    my.showToast({ type: 'success', content: '保存成功' });
    await this.loadData();
  },
  async saveBank() {
    if (!this.data.bankEditable) return;
    if (!this.data.bank_name || !this.data.card_number) {
      my.showToast({ type: 'none', content: '请填写完整银行卡信息' });
      return;
    }
    await bindBank({
      bank_name: this.data.bank_name,
      card_number: this.data.card_number,
      real_name: this.data.real_name,
    });
    my.showToast({ type: 'success', content: '保存成功' });
    await this.loadData();
  },
});

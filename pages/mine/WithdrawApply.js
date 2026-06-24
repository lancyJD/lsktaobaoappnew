const {
  getUserInfo,
  getBankInfo,
  getWithdrawalRule,
  postWithdrawal,
  postSMS,
  getZfbInfo,
} = require('../../api/index');

Page({
  data: {
    initLoading: false,
    submitLoading: false,
    selectedType: 1,
    hasZfb: false,
    hasBank: false,
    currentAmount: '0.00',
    withdrawal_amt: '',
    withdrawCharge: '0.00',
    accountText: '-',
    alipayAccountText: '-',
    bankAccountText: '-',
    auth_code: '',
    msgTitle: '获取验证码',
    disableSms: false,
    count: 60,
    rule: { rule: 2, charge: 0, ratio: 0 },
  },
  onShow() {
    this.init();
  },
  async init(preferredType) {
    this.setData({ initLoading: true });
    my.showLoading({ content: '加载中...' });
    try {
      const user = await getUserInfo();
      const bank = await getBankInfo();
      const zfb = await getZfbInfo();
      const hasZfb = !!user.has_zfb;
      const hasBank = !!user.has_bank;
      if (!hasZfb && !hasBank) {
        my.alert({
          title: '提示',
          content: '请先绑定收款账户',
          success: (res) => {
            if (res.confirm) my.navigateTo({ url: '/pages/mine/WithdrawAccount' });
          },
        });
        return;
      }
      let selectedType = hasZfb ? 1 : 2;
      if (preferredType === 1 && hasZfb) selectedType = 1;
      if (preferredType === 2 && hasBank) selectedType = 2;
      this.setData({
        hasZfb,
        hasBank,
        selectedType,
        currentAmount: (user.balance || 0).toFixed(2),
        alipayAccountText: `${zfb.real_name || ''}(${zfb.account || ''})`,
        bankAccountText: `${(bank.bank_name || '').replace('中国', '')}(${(bank.card_number || '').slice(-4)})`,
        accountText: selectedType === 1
          ? `${user.real_name || ''}(${zfb.account || ''})`
          : `${(bank.bank_name || '').replace('中国', '')}(${(bank.card_number || '').slice(-4)})`,
      });
      await this.loadRule(selectedType);
      this.calcCharge();
    } finally {
      my.hideLoading();
      this.setData({ initLoading: false });
    }
  },
  async switchType(e) {
    if (this.data.initLoading || this.data.submitLoading) return;
    const selectedType = Number(e.currentTarget.dataset.type || 1);
    if (selectedType === 1 && !this.data.hasZfb) return my.showToast({ type: 'none', content: '请先绑定支付宝账户' });
    if (selectedType === 2 && !this.data.hasBank) return my.showToast({ type: 'none', content: '请先绑定银行卡' });
    if (selectedType === this.data.selectedType) return;
    this.setData({ withdrawal_amt: '' });
    this.setData({
      selectedType,
      accountText: selectedType === 1 ? this.data.alipayAccountText : this.data.bankAccountText,
    });
    await this.loadRule(selectedType);
    this.calcCharge();
  },
  onAmtInput(e) {
    if (this.data.initLoading || this.data.submitLoading) return;
    let v = String(e.detail.value || '').replace(/[^\d.]/g, '');
    v = (v.match(/^\d*(\.?\d{0,2})/g) || [''])[0];
    this.setData({ withdrawal_amt: v });
    this.calcCharge();
  },
  onCodeInput(e) { this.setData({ auth_code: e.detail.value || '' }); },
  async loadRule(withdrawal_type) {
    const rule = await getWithdrawalRule(String(withdrawal_type));
    this.setData({ rule: rule || { rule: 2, charge: 0, ratio: 0 } });
  },
  calcCharge() {
    const amt = Number(this.data.withdrawal_amt || 0);
    const rule = this.data.rule || {};
    let charge = 0;
    if (rule.rule === 1) charge = Number(Number(rule.charge || 0).toFixed(2));
    if (rule.rule === 2) charge = Number((amt * Number(rule.ratio || 0)).toFixed(2));
    this.setData({ withdrawCharge: charge.toFixed(2) });
  },
  async sendSMS() {
    if (this.data.initLoading || this.data.submitLoading || this.data.disableSms) return;
    await postSMS('', 'withdrawal');
    this.setData({ disableSms: true });
    this.timer = setInterval(() => {
      const n = this.data.count - 1;
      if (n <= 0) {
        clearInterval(this.timer);
        this.setData({ count: 60, msgTitle: '获取验证码', disableSms: false });
      } else {
        this.setData({ count: n, msgTitle: `重新发送${n}s` });
      }
    }, 1000);
  },
  async submitWithdrawal() {
    if (this.data.initLoading || this.data.submitLoading) return;
    const amtText = String(this.data.withdrawal_amt || '').trim();
    const amt = Number(amtText || 0);
    const currentAmount = Number(this.data.currentAmount);
    const charge = Number(this.data.withdrawCharge || 0);
    if (!amt) return my.showToast({ type: 'none', content: '请输入申请收款金额' });
    if (amt > currentAmount) return my.showToast({ type: 'none', content: '申请金额不能超过可收款金额' });
    if (amt <= charge) return my.showToast({ type: 'none', content: '收款金额不能小于手续费' });
    if (!this.data.auth_code || String(this.data.auth_code).length !== 6) {
      return my.showToast({ type: 'none', content: '请输入6位验证码' });
    }

    this.setData({ submitLoading: true });
    try {
      await postWithdrawal({
        withdrawal_type: this.data.selectedType,
        auth_type: 'sms',
        auth_code: this.data.auth_code,
        withdrawal_amt: amtText,
        partner_order_number: Date.now().toString(),
      });
      my.showToast({ type: 'success', content: '提现申请已提交' });
      setTimeout(() => {
        my.switchTab({ url: '/pages/mine/index' });
      }, 1200);
    } finally {
      this.setData({ submitLoading: false });
    }
  },
  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },
});

const { getUserInfo, getAuth, postSMS } = require('../../api/index');

Page({
  data: {
    is_real: false,
    form: {
      real_name: '',
      id_card: '',
      phone: '',
      auth_code: '',
    },
    msgTitle: '获取验证码',
    disableSms: false,
    count: 60,
    disableSmsBtn: true,
  },
  onShow() {
    this.loadUser();
  },
  async loadUser() {
    const user = await getUserInfo();
    const is_real = Number(user.verify_level || 0) >= 1;
    const form = {
      real_name: user.real_name || '',
      id_card: user.id_card || '',
      phone: user.phone || '',
      auth_code: '',
    };
    this.setData({ is_real, form });
    this.updateSmsBtn();
  },
  onNameInput(e) { this.setData({ 'form.real_name': e.detail.value || '' }); this.updateSmsBtn(); },
  onIdInput(e) { this.setData({ 'form.id_card': e.detail.value || '' }); this.updateSmsBtn(); },
  onPhoneInput(e) { this.setData({ 'form.phone': e.detail.value || '' }); this.updateSmsBtn(); },
  onCodeInput(e) { this.setData({ 'form.auth_code': e.detail.value || '' }); },

  updateSmsBtn() {
    const f = this.data.form;
    const disableSmsBtn = !f.real_name || !f.id_card || !f.phone || this.data.disableSms;
    this.setData({ disableSmsBtn });
  },

  async sendSMS() {
    if (!/^1\d{10}$/.test(String(this.data.form.phone || ''))) {
      my.showToast({ type: 'none', content: '请输入正确手机号' });
      return;
    }
    await postSMS(this.data.form.phone, 'verify');
    this.setData({ disableSms: true });
    this.updateSmsBtn();
    this.timer = setInterval(() => {
      const n = this.data.count - 1;
      if (n <= 0) {
        clearInterval(this.timer);
        this.setData({ count: 60, msgTitle: '获取验证码', disableSms: false });
        this.updateSmsBtn();
      } else {
        this.setData({ count: n, msgTitle: `重新发送${n}s` });
      }
    }, 1000);
  },

  async submit() {
    const { real_name, id_card } = this.data.form;
    if (!real_name || !id_card) {
      my.showToast({ type: 'none', content: '请完整填写认证信息' });
      return;
    }
    if (!/(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/.test(id_card)) {
      my.showToast({ type: 'none', content: '身份证号格式不正确' });
      return;
    }
    const res = await getAuth({ real_name, id_card });
    const code = res && (res.code !== undefined ? res.code : (res.data && res.data.code));
    if (Number(code) === 1) {
      my.showToast({
        type: 'success',
        content: '认证提交成功',
        duration: 1500,
        success: () => {
          setTimeout(() => {
            my.redirectTo({ url: '/pages/mine/CertifiedLevel' });
          }, 1500);
        },
      });
    } else {
      const msg = (res && (res.msg || (res.data && res.data.msg))) || '认证未通过';
      my.showToast({ type: 'none', content: msg });
    }
  },
  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },
});

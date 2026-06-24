const { loginTaobao, postSMS, getUserInfo } = require('../../api/index');
const {
  getStoredJSON,
  persistSessionProfile,
  clearUserCache,
} = require('../../utils/session');
const { buildUnsettledOrderUrl } = require('../../utils/tradeContext');

function redirectAfterSession(session, options) {
  const opts = options || {};
  const fromAutoLogin = !!opts.fromAutoLogin;

  if (session.hasShopOrder) {
    my.redirectTo({ url: buildUnsettledOrderUrl() });
    return;
  }

  if (session.role === 'merchant') {
    my.switchTab({ url: '/pages/mine/index' });
    return;
  }

  if (fromAutoLogin) {
    my.switchTab({ url: '/pages/shop/index_nav' });
    return;
  }

  const pages = (typeof getCurrentPages === 'function' && getCurrentPages()) || [];
  const lastPage = pages[pages.length - 1] || {};
  if (lastPage.route === 'pages/mine/Login') {
    my.switchTab({ url: '/pages/shop/index_nav' });
    return;
  }
  my.navigateBack();
}

async function fetchLoginSession() {
  const data = await getUserInfo();
  if (!data || typeof data !== 'object') {
    throw new Error('获取用户信息失败');
  }
  return persistSessionProfile(getStoredJSON('loginObj', {}), data);
}

function readLoginToken() {
  try {
    return my.getStorageSync({ key: 'loginToken' }).data || '';
  } catch (e) {
    return '';
  }
}

Page({
  data: {
    form: {
      code: '',
      phone: '',
      auth_code: '',
    },
    disableSms: false,
    msgTitle: '获取验证码',
    count: 60,
    isAgree: false,
    smsLoading: false,
    autoLoginLoading: false,
  },

  onShow() {
    this.tryAutoLogin();
  },

  async tryAutoLogin() {
    const token = readLoginToken();
    if (!token || this._autoLoginRunning) return;

    this._autoLoginRunning = true;
    this.setData({ autoLoginLoading: true });

    try {
      const session = await fetchLoginSession();
      redirectAfterSession(session, { fromAutoLogin: true });
    } catch (e) {
      try { my.removeStorageSync({ key: 'loginToken' }); } catch (err) {}
      clearUserCache();
    } finally {
      this._autoLoginRunning = false;
      this.setData({ autoLoginLoading: false });
    }
  },

  onUnload() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },

  onCodeInput(e) {
    this.setData({ 'form.code': e.detail.value || '' });
  },

  onPhoneInput(e) {
    this.setData({ 'form.phone': e.detail.value || '' });
  },

  onAuthCodeInput(e) {
    this.setData({ 'form.auth_code': e.detail.value || '' });
  },

  toggleAgree() {
    this.setData({ isAgree: !this.data.isAgree });
  },

  openAgreement(e) {
    const type = Number((e.currentTarget && e.currentTarget.dataset.type) || 1);
    my.navigateTo({ url: `/pages/mine/Protocle?type=${type}` });
  },

  async sendSMS() {
    if (this.data.disableSms) return;
    const phone = String(this.data.form.phone || '');
    if (!phone) {
      my.showToast({ type: 'none', content: '请输入手机号' });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      my.showToast({ type: 'none', content: '手机号格式不正确' });
      return;
    }
    try {
      await postSMS(phone, 'login');
      my.showToast({ type: 'success', content: '验证码已发送' });
    } finally {
      this.setData({ disableSms: true });
      this.countDown();
    }
  },

  countDown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      const n = this.data.count;
      if (n > 0 && n <= 60) {
        const next = n - 1;
        if (next <= 0) {
          clearInterval(this.timer);
          this.timer = null;
          this.setData({ count: 60, disableSms: false, msgTitle: '获取验证码' });
        } else {
          this.setData({ count: next, msgTitle: `重新发送${next}s` });
        }
      } else {
        clearInterval(this.timer);
        this.timer = null;
        this.setData({ count: 60, disableSms: false, msgTitle: '获取验证码' });
      }
    }, 1000);
  },

  async afterLogin(res) {
    if (!res || !res.token) {
      my.showToast({ type: 'none', content: '登录失败，请稍后重试' });
      return;
    }

    my.setStorageSync({ key: 'loginToken', data: res.token });

    let session;
    try {
      session = await fetchLoginSession();
    } catch (e) {
      try { my.removeStorageSync({ key: 'loginToken' }); } catch (err) {}
      clearUserCache();
      my.showToast({ type: 'none', content: '获取用户信息失败，请重试' });
      return;
    }

    this.setData({
      form: { code: '', phone: '', auth_code: '' },
    });

    my.showToast({ type: 'success', content: '登录成功' });
    redirectAfterSession(session);
  },

  async bindPhone() {
    if (this.data.smsLoading) return;
    if (!this.data.isAgree) {
      my.showToast({ type: 'none', content: '请先勾选用户协议' });
      return;
    }

    const { code, phone, auth_code } = this.data.form;
    if (!phone) {
      my.showToast({ type: 'none', content: '请输入手机号' });
      return;
    }
    if (!auth_code) {
      my.showToast({ type: 'none', content: '请输入验证码' });
      return;
    }

    this.setData({ smsLoading: true });
    try {
      const res = await loginTaobao({ code, phone, auth_code, login_type: 'sms' });
      await this.afterLogin(res);
    } finally {
      this.setData({ smsLoading: false });
    }
  },
});

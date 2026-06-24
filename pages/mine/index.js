const { getUserInfo } = require('../../api/index');
const {
  getStoredJSON,
  persistSessionProfile,
  clearUserCache,
} = require('../../utils/session');

Page({
  data: {
    isLogin: false,
    userInfo: {},
    role: '',
    amount: '0.00',
  },

  onShow() {
    const token = this.getToken();
    if (!token) {
      this.setData({
        isLogin: false,
        userInfo: {},
        role: '',
        amount: '0.00',
      });
      return;
    }
    this.setData({ isLogin: true });
    this.loadUserInfo();
  },

  getToken() {
    try {
      return my.getStorageSync({ key: 'loginToken' }).data || '';
    } catch (e) {
      return '';
    }
  },

  async loadUserInfo() {
    try {
      const data = (await getUserInfo()) || {};
      const session = persistSessionProfile(getStoredJSON('loginObj', {}), data);
      this.setData({
        isLogin: true,
        userInfo: data,
        role: session.role || '',
        amount: Number(data.balance || 0).toFixed(2),
      });
    } catch (err) {
      try { my.removeStorageSync({ key: 'loginToken' }); } catch (e) {}
      clearUserCache();
      this.setData({ isLogin: false, userInfo: {}, role: '', amount: '0.00' });
    }
  },

  checkPhone() {
    if (!this.data.userInfo.phone) {
      my.confirm({
        title: '温馨提示',
        content: '提交卡券需要先绑定手机号哦~',
        confirmButtonText: '去绑定',
        cancelButtonText: '关闭',
        success: ({ confirm }) => {
          if (confirm) {
            my.navigateTo({ url: '/pages/mine/Login' });
          }
        },
      });
      return false;
    }
    return true;
  },

  ensureLogin() {
    if (!this.getToken()) {
      this.goLogin();
      return false;
    }
    return true;
  },

  ensureReal() {
    if (!this.data.userInfo.has_auth) {
      my.confirm({
        title: '温馨提示',
        content: '请先完成实名认证',
        confirmButtonText: '去实名',
        cancelButtonText: '稍后再去',
        success: ({ confirm }) => {
          if (confirm) my.navigateTo({ url: '/pages/mine/CertifiedLevel' });
        },
      });
      return false;
    }
    return true;
  },

  ensureHasAccount() {
    if (!this.data.userInfo.has_account) {
      my.confirm({
        title: '温馨提示',
        content: '请先绑定收款账户',
        confirmButtonText: '去绑定',
        cancelButtonText: '稍后再去',
        success: ({ confirm }) => {
          if (confirm) my.navigateTo({ url: '/pages/mine/WithdrawAccount' });
        },
      });
      return false;
    }
    return true;
  },

  goProductConfig() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    if (this.data.role !== 'merchant') return;
    my.navigateTo({ url: '/pages/merchant/product-config' });
  },

  onTapFundFlow() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    if (this.data.role === 'merchant') {
      my.navigateTo({ url: '/pages/mine/FundFlow' });
    } else {
      my.navigateTo({ url: '/pages/order/WithdrawHistory' });
    }
  },

  goOrder() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    my.switchTab({ url: '/pages/order/index' });
  },

  goCertified() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    my.navigateTo({ url: '/pages/mine/CertifiedLevel' });
  },

  goWithdrawAccount() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    if (!this.ensureReal()) return;
    my.navigateTo({ url: '/pages/mine/WithdrawAccount' });
  },

  goWithdrawApply() {
    if (!this.ensureLogin()) return;
    if (!this.checkPhone()) return;
    if (!this.ensureReal()) return;
    if (!this.ensureHasAccount()) return;
    my.navigateTo({ url: '/pages/mine/WithdrawApply' });
  },

  openKefu() {
    my.confirm({
      title: '联系客服',
      content: '客服电话：400-000-0000\n工作时间：10:00 - 22:00',
      confirmButtonText: '拨打',
      cancelButtonText: '取消',
      success: ({ confirm }) => {
        if (confirm) {
          my.makePhoneCall({ number: '4000000000' });
        }
      },
    });
  },

  goLogin() {
    my.navigateTo({ url: '/pages/mine/Login' });
  },

  confirmLogout() {
    my.confirm({
      title: '退出登录',
      content: '暂时退出登录，稍后可重新登录',
      cancelButtonText: '关闭',
      confirmButtonText: '确定',
      success: ({ confirm }) => {
        if (confirm) this.logout();
      },
    });
  },

  logout() {
    try { my.removeStorageSync({ key: 'loginToken' }); } catch (e) {}
    clearUserCache();
    this.setData({
      isLogin: false,
      userInfo: {},
      role: '',
      amount: '0.00',
    });
    my.showToast({ type: 'success', content: '已退出登录' });
  },
});

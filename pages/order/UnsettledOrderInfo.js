const { getUnsettledOrderInfo } = require('../../api/index');
const { readStorage } = require('../../utils/session');
const {
  syncTradeContextFromQuery,
  syncTradeContextFromLaunch,
  resolveTradeItemId,
  resolveTradeSkuId,
  resolveTradeToken,
} = require('../../utils/tradeContext');

let openTradePlugin = null;
try {
  openTradePlugin = requirePlugin('openTrade');
} catch (e) {
  openTradePlugin = null;
}

function pickDefined() {
  for (let i = 0; i < arguments.length; i += 1) {
    const value = arguments[i];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  return '';
}

function formatMoney(value) {
  if (value === undefined || value === null || value === '') return '-';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return num.toFixed(2);
}

function formatRate(value) {
  if (value === undefined || value === null || value === '') return '-';
  if (typeof value === 'string' && value.indexOf('%') > -1) return value;
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  const percent = Math.abs(num) > 0 && Math.abs(num) < 1 ? num * 100 : num;
  const text = percent % 1 === 0 ? String(percent) : percent.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `${text}%`;
}

function normalizeOrderData(source) {
  const data = source || {};
  const item = data.item || {};
  const order = data.order || {};
  const screenshot = pickDefined(
    data.screenshot,
    data.screenshot_url,
    data.game_screenshot,
    data.image,
    item.screenshot,
    item.screenshot_url,
    item.image,
    order.screenshot,
    order.screenshot_url,
    Array.isArray(data.images) ? data.images[0] : '',
    Array.isArray(order.images) ? order.images[0] : ''
  );
  const orderTime = pickDefined(
    data.order_time,
    data.create_time,
    data.created_at,
    order.order_time,
    order.create_time,
    order.created_at
  );

  return {
    itemTitle: pickDefined(item.title, item.name, item.taobao_title, '-'),
    itemId: pickDefined(item.iid, item.id, item.item_id, item.taobao_item_id, '-'),
    skuId: pickDefined(
      data.sku_id,
      data.skuId,
      order.sku_id,
      order.skuId,
      item.sku_id,
      item.skuId,
      ''
    ),
    tradeToken: pickDefined(
      data.token,
      data.trade_token,
      data.tradeToken,
      order.token,
      order.trade_token,
      order.tradeToken,
      ''
    ),
    orderNumber: pickDefined(order.order_number, data.order_number, '-'),
    expectedNum: pickDefined(order.num, data.num, '-'),
    successNum: pickDefined(order.success_num, order.success_count, data.success_num, '-'),
    priceText: formatMoney(pickDefined(order.price, data.price)),
    settlementText: formatMoney(pickDefined(order.settlement_price, data.settlement_price)),
    serviceRateText: formatRate(pickDefined(order.service_rate, data.service_rate)),
    priceKey: pickDefined(
      data.price_key,
      data.priceKey,
      order.price_key,
      order.priceKey,
      ''
    ),
    orderTime: orderTime || '',
    screenshot: screenshot || '',
  };
}

Page({
  data: {
    isLogin: false,
    loading: true,
    paying: false,
    hasData: false,
    detail: {
      itemTitle: '-',
      itemId: '-',
      skuId: '',
      tradeToken: '',
      priceKey: '',
      orderNumber: '-',
      expectedNum: '-',
      successNum: '-',
      priceText: '-',
      settlementText: '-',
      serviceRateText: '-',
      orderTime: '',
      screenshot: '',
    },
  },

  onLoad(query) {
    this.pageQuery = query || {};
    syncTradeContextFromQuery(this.pageQuery);
  },

  onShow() {
    const app = typeof getApp === 'function' ? getApp() : null;
    if (app && app._lastLaunchOptions) {
      syncTradeContextFromLaunch(app, app._lastLaunchOptions);
    }
    if (this._initPageDone) return;
    this.initPage();
  },

  async initPage() {
    if (this._initPageRunning) return;
    this._initPageRunning = true;
    const token = readStorage('loginToken', '');
    if (!token) {
      this._initPageDone = true;
      this.setData({ isLogin: false, loading: false, hasData: false });
      this._initPageRunning = false;
      return;
    }

    this.setData({ isLogin: true, loading: true });

    let detail = this.data.detail;
    let hasData = false;

    try {
      const itemId = resolveTradeItemId({ query: this.pageQuery });
      if (itemId) {
        const res = await getUnsettledOrderInfo(itemId);
        detail = normalizeOrderData(res || {});
        hasData = !!(
          detail.orderNumber !== '-' ||
          detail.itemTitle !== '-' ||
          detail.screenshot
        );
      }
    } catch (e) {}

    this._initPageDone = true;

    if (!hasData) {
      const role = readStorage('userRole', '');
      const url = role === 'merchant' ? '/pages/mine/index' : '/pages/shop/index_nav';
      this._initPageRunning = false;
      my.switchTab({ url });
      return;
    }

    this.setData({
      detail,
      hasData,
      loading: false,
    });
    this._initPageRunning = false;
  },

  goLogin() {
    my.navigateTo({ url: '/pages/mine/Login' });
  },

  buildCustomization() {
    const detail = this.data.detail || {};
    const text = [];
    let textId = 1;

    if (detail.itemTitle && detail.itemTitle !== '-') {
      text.push({ id: textId, key: '商品名称', content: String(detail.itemTitle) });
      textId += 1;
    }
    if (detail.orderNumber && detail.orderNumber !== '-') {
      text.push({ id: textId, key: '订单号', content: String(detail.orderNumber) });
      textId += 1;
    }
    if (detail.expectedNum && detail.expectedNum !== '-') {
      text.push({ id: textId, key: '预计卡数', content: String(detail.expectedNum) });
      textId += 1;
    }
    if (detail.successNum && detail.successNum !== '-') {
      text.push({ id: textId, key: '成功张数', content: String(detail.successNum) });
    }

    const customization = { text };
    if (detail.screenshot) {
      customization.pic = [
        {
          id: 1,
          url: String(detail.screenshot),
        },
      ];
    }
    return customization;
  },

  handlePayFail(err) {
    this.setData({ paying: false });
    const message = pickDefined(
      err && err.errorMessage,
      err && err.errorMsg,
      err && err.sub_msg,
      err && err.subMsg,
      err && err.message,
      err && err.msg,
      '拉起淘宝下单失败，请稍后重试'
    );
    my.alert({
      title: '下单失败',
      content: String(message),
      buttonText: '我知道了',
    });
  },

  goPay() {
    if (this.data.paying) return;

    const detail = this.data.detail || {};
    const itemId = pickDefined(
      resolveTradeItemId({ query: this.pageQuery }),
      detail.itemId
    );
    const skuId = pickDefined(
      resolveTradeSkuId({ query: this.pageQuery }),
      detail.skuId
    );
    const tradeToken = pickDefined(
      resolveTradeToken({ query: this.pageQuery }),
      detail.tradeToken
    );
    const priceKey = pickDefined(detail.priceKey, '');

    if (!itemId || itemId === '-') {
      my.showToast({ type: 'none', content: '未获取到商品ID' });
      return;
    }
    if (!tradeToken) {
      my.showToast({ type: 'none', content: '未获取到下单token' });
      return;
    }
    if (!openTradePlugin || typeof openTradePlugin.saveOrderForCustom !== 'function') {
      my.showToast({ type: 'none', content: '交易下单插件未就绪' });
      return;
    }

    this.setData({ paying: true });

    openTradePlugin.saveOrderForCustom({
      itemId: String(itemId),
      skuId: String(skuId),
      tradeToken: String(tradeToken),
      priceKey: priceKey ? String(priceKey) : undefined,
      quantity: 1,
      customization: this.buildCustomization(),
      success: () => {
        this.setData({ paying: false });
      },
      fail: (err) => {
        this.handlePayFail(err);
      },
    });
  },
});

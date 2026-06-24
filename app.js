
import {Cloud} from '@tbmp/mp-cloud-sdk';
const { syncTradeContextFromLaunch } = require('./utils/tradeContext');
const cloud = new Cloud();
cloud.init({ env: 'test' });

App({
  cloud,
  globalData: {
    tradeToken: '',
    itemId: '',
    skuId: '',
  },
  _lastLaunchOptions: null,
  onLaunch(options) {

    this._lastLaunchOptions = options || null;
    try {
      syncTradeContextFromLaunch(this, options);
    } catch (e) {}
  },
  onShow(options) {
    const launchOptions = (options && (options.query || options.path)) ? options : this._lastLaunchOptions;
    if (options && (options.query || options.path)) {
      this._lastLaunchOptions = options;
    }
    try {
      syncTradeContextFromLaunch(this, launchOptions);
    } catch (e) {}
  },
});

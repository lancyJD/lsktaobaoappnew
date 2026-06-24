const { readStorage, writeStorage } = require('./session');

const STORAGE_KEYS = {
  itemId: 'tradeItemId',
  skuId: 'tradeSkuId',
  tradeToken: 'tradeToken',
};

const LAUNCH_META_KEYS = {
  path: 1,
  query: 1,
  referrerInfo: 1,
  scene: 1,
  apiCategory: 1,
};

function pickDefined() {
  for (let i = 0; i < arguments.length; i += 1) {
    const value = arguments[i];
    if (value !== undefined && value !== null && value !== '' && value !== '-') {
      return value;
    }
  }
  return '';
}

function decodeMaybe(value) {
  if (typeof value !== 'string') return value;
  try {
    return decodeURIComponent(value.replace(/\+/g, '%20'));
  } catch (e) {
    return value;
  }
}

function tryParseJSON(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return null;

  const candidates = [value, decodeMaybe(value)];
  for (let i = 0; i < candidates.length; i += 1) {
    try {
      return JSON.parse(candidates[i]);
    } catch (e) {}
  }
  return null;
}

function parseQueryString(text) {
  const result = {};
  if (!text || typeof text !== 'string') return result;

  const queryPart = text.indexOf('?') > -1 ? text.split('?').pop() : text;
  queryPart.split('&').forEach((pair) => {
    if (!pair) return;
    const eqIndex = pair.indexOf('=');
    const rawKey = eqIndex > -1 ? pair.slice(0, eqIndex) : pair;
    const rawValue = eqIndex > -1 ? pair.slice(eqIndex + 1) : '';
    if (!rawKey) return;
    result[decodeMaybe(rawKey)] = decodeMaybe(rawValue);
  });
  return result;
}

function normalizeQueryObject(query) {
  if (!query) return {};
  if (typeof query === 'string') return parseQueryString(query);
  if (typeof query !== 'object') return {};

  const normalized = {};
  Object.keys(query).forEach((key) => {
    const value = query[key];
    if (value === undefined || value === null || value === '') return;
    normalized[key] = typeof value === 'string' ? decodeMaybe(value) : value;
  });
  return normalized;
}

function mergePlainObject(target, source) {
  if (!source || typeof source !== 'object') return target;
  Object.keys(source).forEach((key) => {
    const value = source[key];
    if (value === undefined || value === null || value === '') return;
    target[key] = value;
  });
  return target;
}

function expandParamsField(paramsValue, target) {
  const parsed = tryParseJSON(paramsValue);
  if (parsed && typeof parsed === 'object') {
    mergePlainObject(target, parsed);
    return;
  }
  if (typeof paramsValue === 'string' && paramsValue.indexOf('=') > -1) {
    mergePlainObject(target, parseQueryString(paramsValue));
  }
}

function collectLaunchOptionSources(options) {
  const sources = [];
  const pushSource = (source) => {
    if (!source || typeof source !== 'object') return;
    sources.push(source);
  };

  pushSource(options);
  if (options && options.query) {
    pushSource(normalizeQueryObject(options.query));
  }

  const extraData = options && options.referrerInfo && options.referrerInfo.extraData;
  pushSource(extraData);

  if (options && options.path) {
    pushSource(parseQueryString(options.path));
  }

  try {
    if (typeof my !== 'undefined' && typeof my.getLaunchOptionsSync === 'function') {
      const launchOptions = my.getLaunchOptionsSync() || {};
      pushSource(launchOptions);
      pushSource(normalizeQueryObject(launchOptions.query));
      pushSource(launchOptions.referrerInfo && launchOptions.referrerInfo.extraData);
      if (launchOptions.path) {
        pushSource(parseQueryString(launchOptions.path));
      }
    }
  } catch (e) {}

  try {
    if (typeof my !== 'undefined' && typeof my.getEnterOptionsSync === 'function') {
      const enterOptions = my.getEnterOptionsSync() || {};
      pushSource(enterOptions);
      pushSource(normalizeQueryObject(enterOptions.query));
      pushSource(enterOptions.referrerInfo && enterOptions.referrerInfo.extraData);
      if (enterOptions.path) {
        pushSource(parseQueryString(enterOptions.path));
      }
    }
  } catch (e) {}

  return sources;
}

function parseLaunchQuery(options) {
  const merged = {};
  const sources = collectLaunchOptionSources(options);

  sources.forEach((source) => {
    Object.keys(source).forEach((key) => {
      if (LAUNCH_META_KEYS[key]) return;
      const value = source[key];
      if (value === undefined || value === null || value === '') return;
      merged[key] = typeof value === 'string' ? decodeMaybe(value) : value;
    });
    expandParamsField(source.params, merged);
  });

  expandParamsField(merged.params, merged);
  return merged;
}

function syncTradeContextFromLaunch(app, options) {
  if (!app) return {};
  const params = parseLaunchQuery(options);
  const globalData = app.globalData || (app.globalData = {});

  const itemId = pickDefined(
    params.itemId,
    params.item_id,
    params.iid,
    params.taobao_item_id
  );
  const skuId = pickDefined(params.skuId, params.sku_id);
  const tradeToken = pickDefined(
    params.tradeToken,
    params.trade_token,
    params.token
  );

  if (itemId) {
    globalData.itemId = String(itemId);
    writeStorage(STORAGE_KEYS.itemId, globalData.itemId);
  }
  if (skuId) {
    globalData.skuId = String(skuId);
    writeStorage(STORAGE_KEYS.skuId, globalData.skuId);
  }
  if (tradeToken) {
    globalData.tradeToken = String(tradeToken);
    writeStorage(STORAGE_KEYS.tradeToken, globalData.tradeToken);
  }

  if (options) {
    app._lastLaunchOptions = options;
  }

  return {
    itemId: globalData.itemId || '',
    skuId: globalData.skuId || '',
    tradeToken: globalData.tradeToken || '',
  };
}

function syncTradeContextFromQuery(query) {
  const app = typeof getApp === 'function' ? getApp() : null;
  if (!app) return {};
  return syncTradeContextFromLaunch(app, { query: query || {} });
}

function buildUnsettledOrderUrl() {
  const itemId = resolveTradeItemId();
  if (!itemId) return '/pages/order/UnsettledOrderInfo';
  return `/pages/order/UnsettledOrderInfo?itemId=${encodeURIComponent(itemId)}`;
}

function resolveTradeItemId(extraSources) {
  const app = typeof getApp === 'function' ? getApp() : null;
  const globalData = (app && app.globalData) || {};
  const query = (extraSources && extraSources.query) || {};

  if (app && app._lastLaunchOptions) {
    const launchParams = parseLaunchQuery(app._lastLaunchOptions);
    const fromLaunch = pickDefined(
      launchParams.itemId,
      launchParams.item_id,
      launchParams.iid,
      launchParams.taobao_item_id
    );
    if (fromLaunch) return String(fromLaunch);
  }

  return pickDefined(
    query.itemId,
    query.item_id,
    query.iid,
    query.taobao_item_id,
    globalData.itemId,
    readStorage(STORAGE_KEYS.itemId, '')
  );
}

function resolveTradeSkuId(extraSources) {
  const app = typeof getApp === 'function' ? getApp() : null;
  const globalData = (app && app.globalData) || {};
  const query = (extraSources && extraSources.query) || {};

  if (app && app._lastLaunchOptions) {
    const launchParams = parseLaunchQuery(app._lastLaunchOptions);
    const fromLaunch = pickDefined(launchParams.skuId, launchParams.sku_id);
    if (fromLaunch) return String(fromLaunch);
  }

  return pickDefined(
    query.skuId,
    query.sku_id,
    globalData.skuId,
    readStorage(STORAGE_KEYS.skuId, '')
  );
}

function resolveTradeToken(extraSources) {
  const app = typeof getApp === 'function' ? getApp() : null;
  const globalData = (app && app.globalData) || {};
  const query = (extraSources && extraSources.query) || {};

  if (app && app._lastLaunchOptions) {
    const launchParams = parseLaunchQuery(app._lastLaunchOptions);
    const fromLaunch = pickDefined(
      launchParams.tradeToken,
      launchParams.trade_token,
      launchParams.token
    );
    if (fromLaunch) return String(fromLaunch);
  }

  return pickDefined(
    query.tradeToken,
    query.trade_token,
    query.token,
    globalData.tradeToken,
    readStorage(STORAGE_KEYS.tradeToken, '')
  );
}



module.exports = {
  parseLaunchQuery,
  syncTradeContextFromLaunch,
  syncTradeContextFromQuery,
  resolveTradeItemId,
  resolveTradeSkuId,
  resolveTradeToken,
  buildUnsettledOrderUrl,
};

function readStorage(key, defaultValue) {
  try {
    const data = my.getStorageSync({ key }).data;
    return typeof data === 'undefined' ? defaultValue : data;
  } catch (e) {
    return defaultValue;
  }
}

function writeStorage(key, data) {
  try {
    my.setStorageSync({ key, data });
  } catch (e) {}
}

function removeStorage(key) {
  try {
    my.removeStorageSync({ key });
  } catch (e) {}
}

function getStoredJSON(key, fallback) {
  const raw = readStorage(key, '');
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function pickDefined() {
  for (let i = 0; i < arguments.length; i += 1) {
    const value = arguments[i];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  return undefined;
}

function normalizeTruthy(value) {
  if (value === true || value === 1) return true;
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase();
    if (text === 'true' || text === '1') return true;
  }
  return false;
}

function toPlainObject(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (e) {
      return {};
    }
  }
  return {};
}

function extractTaobaoAuth() {
  let merged = {};
  for (let i = 0; i < arguments.length; i += 1) {
    const source = toPlainObject(arguments[i]);
    const nested = toPlainObject(
      pickDefined(
        source.taobao_auth,
        source.taobaoAuth,
        source.taobao_user,
        source.taobaoUser,
        source.shop_info,
        source.shopInfo,
        source.auth_info,
        source.authInfo
      )
    );
    merged = Object.assign({}, merged, source, nested);
  }

  const taobaoUserId = pickDefined(
    merged.taobao_user_id,
    merged.taobao_uid,
    merged.taobao_seller_id,
    merged.seller_id,
    merged.sellerId,
    merged.tb_user_id,
    merged.tbUserId
  );
  const taobaoNick = pickDefined(
    merged.taobao_nick,
    merged.taobao_user_nick,
    merged.seller_nick,
    merged.nick,
    merged.tb_nick,
    merged.tbNick
  );
  const shopName = pickDefined(
    merged.taobao_shop_name,
    merged.shop_name,
    merged.store_name,
    merged.shopName
  );

  return {
    taobaoUserId: taobaoUserId ? String(taobaoUserId) : '',
    taobaoNick: taobaoNick ? String(taobaoNick) : '',
    shopName: shopName ? String(shopName) : '',
  };
}

function persistSessionProfile() {
  let merged = {};
  for (let i = 0; i < arguments.length; i += 1) {
    merged = Object.assign({}, merged, toPlainObject(arguments[i]));
  }
  if (merged.token) delete merged.token;

  const role = pickDefined(merged.role, 'merchant');
  const hasShopOrderValue = pickDefined(
    merged.has_shop_order,
    merged.hasShopOrder,
    merged.data && merged.data.has_shop_order,
    merged.data && merged.data.hasShopOrder
  );
  const hasShopOrder = normalizeTruthy(hasShopOrderValue);
  const taobaoAuth = extractTaobaoAuth(merged);

  writeStorage('userRole', role);
  writeStorage('hasShopOrder', hasShopOrder);
  writeStorage('loginObj', JSON.stringify(merged));
  writeStorage('taobaoAuthInfo', JSON.stringify(taobaoAuth));

  return {
    role,
    hasShopOrder,
    taobaoAuth,
    profile: merged,
  };
}

function clearUserCache() {
  removeStorage('userRole');
  removeStorage('loginObj');
  removeStorage('hasShopOrder');
  removeStorage('taobaoAuthInfo');
  removeStorage('tbAccessToken');
  removeStorage('taobaoAccessToken');
}

module.exports = {
  readStorage,
  writeStorage,
  removeStorage,
  getStoredJSON,
  extractTaobaoAuth,
  persistSessionProfile,
  clearUserCache,
};

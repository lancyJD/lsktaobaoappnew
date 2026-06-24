const cloud = require('@tbmp/mp-cloud-sdk').default;

const CLOUD_APP_ID = '60366';
const DOMAIN = 'https://recycle-tb-test.leshouka.com';
let cloudReady = false;

async function request({ url, method = 'GET', data = {} }) {
  if (!cloudReady) {
    await cloud.init({ env: 'test' });
    cloudReady = true;
  }

  const token = my.getStorageSync({ key: 'loginToken' }).data || '';
  const isGet = method.toUpperCase() === 'GET';

  let result;
  try {
    result = await cloud.application.httpRequest({
      path: url,
      method,
      headers: {
        'Content-Type': isGet ? 'application/x-www-form-urlencoded' : 'application/json;charset=UTF-8',
        'Authorization': token,
      },
      ...(isGet ? { params: data } : { body: data }),
      exts: {
        cloudAppId: CLOUD_APP_ID,
        timeout: 10000,
        domain: DOMAIN,
      },
    });
  } catch (e) {
    my.showToast({ type: 'none', content: '网络异常，请稍后重试' });
    throw e;
  }

  return result;
}

module.exports = { request };

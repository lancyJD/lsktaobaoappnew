const { request } = require('../utils/request');

function getUserInfo() {
  return request({ url: '/api/user/info' });
}

function getOrders(status) {
  return request({
    url: '/api/order/list',
    method: 'GET',
    data: { status },
  });
}

function getOrderInfo(order_number) {
  return request({
    url: '/api/order/order_info',
    method: 'GET',
    data: { order_number },
  });
}

function getUnsettledOrderInfo(item_id) {
  return request({
    url: '/api/order/unsettled_order_info',
    method: 'GET',
    data: {item_id}
  });
}

function createOrder(data) {
  return request({
    url: '/api/order/order',
    method: 'POST',
    data,
  });
}

function submitCards(data) {
  return request({
    url: '/api/order/card_submit',
    method: 'POST',
    data,
  });
}

function confirmOrder(data) {
  return request({
    url: '/api/order/order_confirm',
    method: 'POST',
    data,
  });
}

function loginTaobao(data) {
  return request({
    url: '/api/user/login',
    method: 'POST',
    data,
  });
}

function postSMS(phone, sms_code) {
  return request({
    url: '/api/user/sms',
    method: 'POST',
    data: {
      sms_code: sms_code || 'login',
      phone: phone || undefined,
    },
  });
}

function searchSpus(keyword) {
  return request({
    url: '/api/mall/search_spus',
    method: 'GET',
    data: keyword ? { keyword } : {},
  });
}

function getFundFlow() {
  return request({
    url: '/api/user/fund_flow',
    method: 'GET',
  });
}

function getWithdrawalHistory() {
  return request({
    url: '/api/user/withdrawal_history',
    method: 'GET',
  });
}

function setAccount(data) {
  return request({
    url: '/api/user/zfb',
    method: 'POST',
    data,
  });
}

function getZfbInfo() {
  return request({
    url: '/api/user/zfb_info',
    method: 'GET',
  });
}

function getBankInfo() {
  return request({
    url: '/api/user/bank_info',
    method: 'GET',
  });
}

function bindBank(data) {
  return request({
    url: '/api/user/bank',
    method: 'POST',
    data,
  });
}

function getWithdrawalInfo() {
  return request({
    url: '/api/user/withdrawal_info',
    method: 'GET',
  });
}

function postWithdrawal(data) {
  return request({
    url: '/api/user/withdrawal',
    method: 'POST',
    data,
  });
}

function getWithdrawalRule(withdrawal_type) {
  return request({
    url: '/api/user/withdrawal_rule',
    method: 'GET',
    data: { withdrawal_type },
  });
}

function getAuth(params) {
  return request({
    url: '/api/user/init_auth',
    method: 'POST',
    data: params,
  });
}

function getAuthResult() {
  return request({
    url: '/api/user/auth_info',
    method: 'GET',
  });
}

function getPriceKey(data) {
  return request({
    url: '/api/order/price_key',
    method: 'POST',
    data,
  });
}

function getTaobaoProductConfigList(params) {
  return request({
    url: '/api/mall/taobao_product_config/list',
    method: 'GET',
    data: params || {},
  });
}

module.exports = {
  getUserInfo,
  getOrders,
  getOrderInfo,
  getUnsettledOrderInfo,
  createOrder,
  submitCards,
  confirmOrder,
  loginTaobao,
  postSMS,
  searchSpus,
  getFundFlow,
  getWithdrawalHistory,
  setAccount,
  getZfbInfo,
  getBankInfo,
  bindBank,
  getWithdrawalInfo,
  postWithdrawal,
  getWithdrawalRule,
  getAuth,
  getAuthResult,
  getPriceKey,
  getTaobaoProductConfigList,
};

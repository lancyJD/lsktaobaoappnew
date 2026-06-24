/**
 * 商品配置（淘宝商品与游戏、发货模式映射）
 * 淘宝开放平台文档参考：https://open.taobao.com/doc.htm?docId=121871&docType=1#ss3
 */
const { getTaobaoProductConfigList } = require('../../api/index');

const TAOBAO_DOC =
  'https://open.taobao.com/doc.htm?docId=121871&docType=1#ss3';

Page({
  data: {
    loading: false,
    filterTaobaoId: '',
    filterTaobaoName: '',
    gameLabels: ['请选择游戏', '王者荣耀', '和平精英', '英雄联盟手游'],
    gameIndex: 0,
    deliveryLabels: ['请选择发货模式', '自动发货', '手动发货'],
    deliveryIndex: 0,
    authStatusText: '未授权',
    list: [],
  },

  onShow() {
    this.refreshAuthStatus();
    this.loadList();
  },

  refreshAuthStatus() {
    try {
      const v = my.getStorageSync({ key: 'taobaoMainAuth' }).data;
      if (v === '1' || v === true) {
        this.setData({ authStatusText: '已授权' });
      } else {
        this.setData({ authStatusText: '未授权' });
      }
    } catch (e) {
      this.setData({ authStatusText: '未授权' });
    }
  },

  onTaobaoIdInput(e) {
    this.setData({ filterTaobaoId: e.detail.value || '' });
  },
  onTaobaoNameInput(e) {
    this.setData({ filterTaobaoName: e.detail.value || '' });
  },
  onGameChange(e) {
    this.setData({ gameIndex: Number(e.detail.value || 0) });
  },
  onDeliveryChange(e) {
    this.setData({ deliveryIndex: Number(e.detail.value || 0) });
  },

  buildQuery() {
    const q = {};
    const id = String(this.data.filterTaobaoId || '').trim();
    const name = String(this.data.filterTaobaoName || '').trim();
    if (id) q.taobao_item_id = id;
    if (name) q.taobao_title = name;
    if (this.data.gameIndex > 0) {
      q.game = this.data.gameLabels[this.data.gameIndex];
    }
    if (this.data.deliveryIndex > 0) {
      q.delivery_mode = this.data.deliveryLabels[this.data.deliveryIndex];
    }
    return q;
  },

  async loadList() {
    this.setData({ loading: true });
    try {
      const data = await getTaobaoProductConfigList(this.buildQuery());
      const rows = Array.isArray(data) ? data : ((data && data.list) || []);
      const list = rows.map((row, i) => ({
        ...row,
        id: row.id || row.taobao_item_id || `row_${i}`,
      }));
      this.setData({ list });
    } catch (e) {
      this.setData({ list: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  onSearch() {
    this.loadList();
  },

  onAuthRefresh() {
    my.confirm({
      title: '主账号授权',
      content:
        '请在淘宝开放平台完成应用授权后，由服务端同步授权状态。当前为演示：可将本地标记设为已授权。',
      confirmButtonText: '标记已授权',
      cancelButtonText: '取消',
      success: ({ confirm }) => {
        if (confirm) {
          try {
            my.setStorageSync({ key: 'taobaoMainAuth', data: '1' });
          } catch (err) {}
          this.setData({ authStatusText: '已授权' });
          my.showToast({ type: 'success', content: '已更新本地状态' });
        }
      },
    });
  },

  onAddConfig() {
    my.showToast({ type: 'none', content: '添加商品配置：请对接后端新增接口后接入表单页' });
  },

  onEditItem(e) {
    const item = e.currentTarget.dataset.item;
    my.showToast({
      type: 'none',
      content: `编辑：${(item && item.taobao_item_id) || ''}`,
    });
  },

  openTaobaoDoc() {
    my.confirm({
      title: '淘宝开放平台文档',
      content: `${TAOBAO_DOC}\n\n是否复制链接？`,
      confirmButtonText: '复制',
      cancelButtonText: '关闭',
      success: ({ confirm }) => {
        if (confirm) {
          my.setClipboard({ text: TAOBAO_DOC });
          my.showToast({ type: 'success', content: '已复制' });
        }
      },
    });
  },
});

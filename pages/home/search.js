const { searchSpus } = require('../../api/index');

Page({
  data: {
    from: '',
    keyword: '',
    list: [],
  },
  onLoad(query) {
    this.setData({ from: (query && query.from) || '' });
    this.loadList('');
  },
  onInput(e) {
    const keyword = (e.detail && e.detail.value) || '';
    this.setData({ keyword });
    if (this._t) clearTimeout(this._t);
    this._t = setTimeout(() => {
      this.loadList(keyword);
    }, 400);
  },
  onSearch() {
    this.loadList(this.data.keyword);
  },
  async loadList(keyword) {
    try {
      const res = await searchSpus(keyword);
      this.setData({ list: Array.isArray(res) ? res : [] });
    } catch (err) {
      this.setData({ list: [] });
    }
  },
  selectItem(e) {
    const idx = Number(e.currentTarget.dataset.index || 0);
    const item = this.data.list[idx] || {};
    const productType = item.product_type || '';
    my.setStorageSync({ key: 'indexCode', data: productType });
    my.setStorageSync({ key: 'indexSpuCode', data: productType });
    my.setStorageSync({ key: 'indexName', data: item.spu_name || '' });
    if (this.data.from === 'create-order') {
      my.navigateBack();
      return;
    }
    my.switchTab({ url: '/pages/shop/index_nav' });
  },
});

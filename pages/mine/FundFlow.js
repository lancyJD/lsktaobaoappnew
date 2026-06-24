const { getFundFlow } = require('../../api/index');

Page({
  data: { list: [], loading: false },
  onShow() {
    this.loadData();
  },
  async loadData() {
    this.setData({ loading: true });
    try {
      const data = await getFundFlow();
      this.setData({ list: Array.isArray(data) ? data : ((data && data.list) || []) });
    } catch (err) {
      this.setData({ list: [] });
    } finally {
      this.setData({ loading: false });
    }
  },
});

// L-06 人际关系深度链接：事件列表 + 轻量档案 双区
const storage = require('../../utils/storage');
const validate = require('../../utils/validate');
const date = require('../../utils/date');

Page({
  data: {
    zone: 'events',
    events: [], profiles: [],
    // 事件表单
    person: '', eventDate: '', scene: '', talk: '', insight: '', nextPlan: '',
    // 档案表单
    pName: '', relation: '', importantDate: ''
  },
  onLoad() { this.setData({ eventDate: date.today() }); },
  onShow() { this.refresh(); },
  refresh() {
    const dl = storage.getDeepLinks();
    this.setData({ events: dl.events || [], profiles: dl.profiles || [] });
  },
  switchZone(e) { this.setData({ zone: e.currentTarget.dataset.zone }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },

  saveEvent() {
    validate.required(this.data.person, '链接对象');
    const dl = storage.getDeepLinks();
    dl.events.push({
      id: 'e_' + Date.now(), person: this.data.person, date: this.data.eventDate,
      scene: this.data.scene, talk: this.data.talk, insight: this.data.insight, nextPlan: this.data.nextPlan
    });
    storage.saveDeepLinks(dl);
    this.setData({ person: '', scene: '', talk: '', insight: '', nextPlan: '' });
    this.refresh();
  },
  saveProfile() {
    validate.required(this.data.pName, '姓名');
    const dl = storage.getDeepLinks();
    dl.profiles.push({ id: 'p_' + Date.now(), name: this.data.pName, relation: this.data.relation, importantDate: this.data.importantDate });
    storage.saveDeepLinks(dl);
    this.setData({ pName: '', relation: '', importantDate: '' });
    this.refresh();
  },
  deleteEvent(e) {
    const id = e.currentTarget.dataset.id;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { const dl = storage.getDeepLinks(); dl.events = dl.events.filter(x => x.id !== id); storage.saveDeepLinks(dl); self.refresh(); }
    }});
  },
  deleteProfile(e) {
    const id = e.currentTarget.dataset.id;
    const self = this;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success(r) {
      if (r.confirm) { const dl = storage.getDeepLinks(); dl.profiles = dl.profiles.filter(x => x.id !== id); storage.saveDeepLinks(dl); self.refresh(); }
    }});
  }
});

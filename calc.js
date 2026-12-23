/* Copyright © 휘온세무회계 (WHION TAX & REALTY). All rights reserved. 무단 복제 · 재가공 · 배포 금지 */
window.Fee = (function () {
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const steps = (list, rev) => { const s = [...list].reverse().find(x => rev > x.over) || list[0];
    return s.base + Math.max(0, rev - s.over) * 1e8 * s.rate / 100; };
  const bracket = (list, rev) => list.findIndex(b => b.to == null || rev < b.to || (b.incl && rev === b.to));
  function quote(v, o) {               // o: {t, k:'indiv'|'corp', g, r, p, l}
    const rev = o.r, corp = o.t === 'general' && o.k === 'corp';
    const grp = v.sincere[o.t === 'general' ? o.g : 3];
    const isSincere = !corp && rev >= grp.threshold;
    const lite = o.t === 'general' && !corp && rev < 0.36 && o.p === 'lite';
    const key = lite ? 'lite' : o.t !== 'general' ? o.t : corp ? 'corp' : isSincere ? 'sincere' : 'indiv';
    const list = v.monthly[key], i = lite ? (o.l || 0) : bracket(list, rev), m = list[i].fee;
    const adjKey = corp ? 'corp' : 'indiv';
    const base = (o.t === 'vet' && rev > 100) ? null : steps(v.adjust[adjKey], rev), cut = (o.a || 0) / 1e4;
    let add = 0;
    if (o.f === 'startup' && o.t !== 'med') add = base == null ? null : base * v.relief.std[0].rate / 100;
    if (o.f === 'hire') add = o.t !== 'med' ? cut * 1e8 * v.relief.std[1].rate / 100 : cut <= v.relief.med[0].to ? cut * 1e8 * v.relief.med[0].rate / 100 : null;
    const adjust = base == null || add == null ? null : base + add;
    const sincere = isSincere ? steps(grp.steps, rev) : 0;
    return { key, i, monthly: m, adjKey, base, add, adjust, isSincere, sincere, corp, lite,
      total: m == null || adjust == null ? null : m * 12 + adjust + sincere };
  }
  const gaps = list => list.slice(1).map((s, i) => { const p = list[i], end = p.base + (s.over - p.over) * 1e8 * p.rate / 100;
    return Math.abs(end - s.base) > 1 ? { over: s.over, end, base: s.base } : null; }).filter(Boolean);
  const proFrom = (plus, fee) => { const i = plus.findIndex(b => b.fee == null || b.fee >= fee), p = plus[i - 1];
    return i < 0 ? '' : i === 0 ? '전 구간' : `${p.to}억 ${p.incl ? '초과' : '이상'}`; };
  return { won, steps, quote, gaps, proFrom };
})();
window.Link = {
  cat: id => WHION.common.cats.find(c => c.id === id) || WHION.common.cats[0],
  set(o, id) { const c = this.cat(id); o.c = c.id; o.g = c.g; o.t = c.id === 'med' || c.id === 'vet' ? c.id : 'general'; if (o.t === 'med' && o.f === 'startup') o.f = ''; return o; },
  make(o, ver) {
    const gen = o.t === 'general', corp = gen && o.k === 'corp', x = [o.c, o.r];
    if (corp) x.push('corp'); else if (gen && o.r < 0.36 && o.p === 'lite') x.push('lite' + (o.l + 1));
    if (o.f === 'startup') x.push('startup'); if (o.f === 'hire') x.push('hire' + (o.a || 0));
    if (ver && ver !== WHION.first) x.push(ver);
    return x.join('-');
  },
  read(h) {
    const [id, r, ...x] = h.replace(/^#/, '').split('-'), v = parseFloat(r), lite = x.find(y => /^lite[1-3]$/.test(y)), hire = x.find(y => /^hire\d+$/.test(y));
    return this.set({ k: x.includes('corp') ? 'corp' : 'indiv', r: v >= 0 ? v : 3, p: lite ? 'lite' : 'plus', l: lite ? +lite.slice(4) - 1 : 0,
      f: x.includes('startup') ? 'startup' : hire ? 'hire' : '', a: hire ? +hire.slice(4) : 1000,
      ver: x.find(y => WHION.versions[y]) || WHION.first, preview: x.includes('preview') }, id);
  }
};

/* The money rules. No screen code here, so this is the file to read (or change) if you want a different split.
   Amounts are whole numbers in the smallest unit of a currency: yen for JPY, cents for USD. */
const Split = {
  digits: c => (['JPY', 'KRW', 'VND'].includes(c) ? 0 : 2),

  // An expense converted to the currency the trip settles in.
  toBase(trip, e) {
    if (e.cur === trip.base) return e.amount;
    return Math.round(e.amount / 10 ** Split.digits(e.cur) * trip.rate * 10 ** Split.digits(trip.base));
  },

  // Each group's weight = adults + children x child share. Uses this expense's own headcount if it has one.
  // A ticket is charged exactly: adults x adult price + children x child price. Free entries cost nothing.
  weights(trip, e) {
    if (e.kind === 'ticket') return Object.fromEntries(e.in.map(id => {
      const n = e.tix[id] || { a: 0, c: 0 };
      return [id, n.a * e.price.a + n.c * e.price.c];
    }));
    const kid = (e.kid ?? trip.kid) / 100, w = {};
    for (const id of e.in) {
      const g = trip.groups.find(x => x.id === id);
      const n = e.split?.[id] ?? (g ? { a: g.adults, c: g.kids } : { a: 0, c: 0 });
      w[id] = n.a + n.c * kid;
    }
    return w;
  },

  // Each group's exact (unrounded) share of one expense.
  shares(trip, e) {
    const w = Split.weights(trip, e), sum = Object.values(w).reduce((a, b) => a + b, 0), total = Split.toBase(trip, e);
    if (!(sum > 0)) return { [e.payer]: total }; // nobody left to charge: it stays with whoever paid
    return Object.fromEntries(Object.entries(w).map(([id, v]) => [id, total * v / sum]));
  },

  compute(trip, expenses) {
    const rows = trip.groups.map(g => ({ id: g.id, paid: 0, share: 0, sent: 0, got: 0, net: 0 }));
    const row = id => rows.find(r => r.id === id) || { paid: 0, share: 0, sent: 0, got: 0 };
    let total = 0;
    for (const e of expenses) {
      const v = Split.toBase(trip, e);
      if (e.type === 'repay') { row(e.payer).sent += v; row(e.to).got += v; continue; }
      total += v;
      row(e.payer).paid += v;
      for (const [id, s] of Object.entries(Split.shares(trip, e))) row(id).share += s;
    }
    // Round once, at the end, handing leftover yen to the largest fractions so shares equal the total exactly.
    const exact = rows.map(r => r.share + 1e-7);
    rows.forEach((r, i) => { r.share = Math.floor(exact[i]); });
    let left = total - rows.reduce((a, r) => a + r.share, 0);
    const order = rows.map((_, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1) || a - b);
    for (let i = 0; left > 0 && order.length; i++, left--) rows[order[i % order.length]].share++;
    rows.forEach(r => { r.net = r.paid + r.sent - r.share - r.got; });
    return { total, rows, transfers: Split.settle(rows) };
  },

  // Turn balances into a short list of payments: exact matches first, then biggest debt to biggest credit.
  settle(rows) {
    const owe = rows.filter(r => r.net < 0).map(r => ({ id: r.id, n: -r.net }));
    const due = rows.filter(r => r.net > 0).map(r => ({ id: r.id, n: r.net }));
    const out = [], pay = (o, d, amount) => { out.push({ from: o.id, to: d.id, amount }); o.n -= amount; d.n -= amount; };
    for (const o of owe) { const d = due.find(x => x.n === o.n); if (d && o.n) pay(o, d, o.n); }
    for (;;) {
      const o = owe.filter(x => x.n > 0).sort((a, b) => b.n - a.n)[0], d = due.filter(x => x.n > 0).sort((a, b) => b.n - a.n)[0];
      if (!o || !d) return out;
      pay(o, d, Math.min(o.n, d.n));
    }
  }
};
if (typeof module !== 'undefined') module.exports = Split;

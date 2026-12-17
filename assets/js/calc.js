/* سراج — حساب خطة المرابحة والجدول */
(function (w) {
  'use strict';
  var U = w.U, S = w.SIRAJ;

  function plan(price, downPct, months) {
    var st = S.SETTINGS;
    var cash = Math.max(0, Math.round(price));
    var pct = Math.min(Math.max(downPct, 0), 90);
    var down = Math.round(cash * pct / 100);
    var financed = cash - down;
    var rate = 0;
    st.plans.forEach(function (p) { if (+p.months === +months) rate = +p.rate; });
    var profit = Math.round(financed * rate / 100);
    var monthlyRaw = months > 0 ? (financed + profit) / months : financed;
    var monthly = Math.ceil(monthlyRaw / 5) * 5;
    var total = monthly * months + down;
    return {
      cash: cash, downPct: pct, down: down, financed: financed, rate: rate,
      profit: profit, months: +months, monthly: monthly, total: total,
      totalProfit: total - cash
    };
  }

  function schedule(startISO, months, monthly) {
    var out = [];
    for (var i = 1; i <= months; i++) {
      out.push({ n: i, due: U.addMonths(startISO, i), amount: monthly, paidAt: null, method: null, requested: false });
    }
    return out;
  }

  function orderStats(o) {
    var paid = 0, remaining = 0, overdue = 0, next = null, overdueAmt = 0;
    var now = Date.now();
    (o.installments || []).forEach(function (it) {
      if (it.paidAt) { paid += it.amount; }
      else {
        remaining += it.amount;
        if (new Date(it.due).getTime() < now - 86400000) { overdue++; overdueAmt += it.amount; }
        else if (!next) next = it;
      }
    });
    if (!next) {
      (o.installments || []).forEach(function (it) { if (!it.paidAt && !next) next = it; });
    }
    var totalDue = (o.plan && o.plan.total) || 0;
    return {
      paid: paid, remaining: remaining, overdue: overdue, overdueAmt: overdueAmt,
      next: next, progress: totalDue ? Math.min(100, Math.round(paid / totalDue * 100)) : 0,
      count: (o.installments || []).length,
      paidCount: (o.installments || []).filter(function (i) { return !!i.paidAt; }).length
    };
  }

  function incomeShare(monthly, income) {
    if (!income) return 0;
    return Math.round(monthly / income * 100);
  }

  w.CALC = { plan: plan, schedule: schedule, orderStats: orderStats, incomeShare: incomeShare };
})(window);

/* سراج — حساب خطة المرابحة والجدول */
(function (w) {
  'use strict';
  var U = w.U, S = w.SIRAJ;

  /* معادلة واحدة مستخدمة في كل الشاشات:
     المبلغ الممول      = سعر الكاش − المقدم
     ربح المرابحة       = المبلغ الممول × نسبة الربح (ثابت وقت العقد)
     إجمالي سعر البيع   = سعر الكاش + ربح المرابحة
     المطلوب تقسيطه     = إجمالي سعر البيع − المقدم
     القسط الشهري       = المطلوب تقسيطه ÷ عدد الشهور (تقريب لتحت)
     القسط الأخير       = المطلوب تقسيطه − (القسط × (عدد الشهور − ١))  ← بيشيل فرق التقريب
     مجموع الأقساط + المقدم = إجمالي سعر البيع بالقرش */
  function plan(price, downPct, months) {
    var st = S.SETTINGS;
    var cash = Math.max(0, Math.round(+price || 0));
    var pct = Math.min(Math.max(+downPct || 0, 0), 90);
    var n = Math.max(1, Math.round(+months || 12));
    var down = Math.round(cash * pct / 100);
    var financed = cash - down;
    var rate = 0;
    (st.plans || []).forEach(function (p) { if (+p.months === n) rate = +p.rate; });
    var profit = Math.round(financed * rate / 100);
    var total = cash + profit;
    var payable = Math.max(0, total - down);
    var monthly = Math.floor(payable / n);
    if (monthly < 1 && payable > 0) monthly = 1;
    var lastAmount = payable - monthly * (n - 1);
    return {
      cash: cash, downPct: pct, down: down, financed: financed, rate: rate,
      profit: profit, months: n, total: total, payable: payable,
      monthly: monthly, lastAmount: lastAmount, totalProfit: profit
    };
  }

  /* جدول الأقساط: نفس مبالغ الخطة، والقسط الأخير بيشيل فرق التقريب */
  function schedule(startISO, p) {
    var out = [];
    var months = (p && +p.months) || 0;
    var monthly = (p && +p.monthly) || 0;
    var last = (p && typeof p.lastAmount === 'number') ? +p.lastAmount : monthly;
    for (var i = 1; i <= months; i++) {
      out.push({
        n: i, due: U.addMonths(startISO, i),
        amount: (i === months ? last : monthly),
        paidAt: null, method: null, requested: false
      });
    }
    return out;
  }

  function orderStats(o) {
    var p = o.plan || {};
    var payable = (typeof p.payable === 'number') ? p.payable : Math.max(0, (p.total || 0) - (p.down || 0));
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
    if (!(o.installments || []).length) remaining = payable;
    return {
      paid: paid, remaining: remaining, payable: payable,
      overdue: overdue, overdueAmt: overdueAmt, next: next,
      progress: payable ? Math.min(100, Math.round(paid / payable * 100)) : 0,
      count: (o.installments || []).length,
      paidCount: (o.installments || []).filter(function (i) { return !!i.paidAt; }).length
    };
  }

  function incomeShare(monthly, income) {
    if (!income) return 0;
    return Math.round(monthly / income * 100);
  }

  /* ملاحظة القسط الأخير لو مختلف عن باقي الأقساط */
  function lastNote(p) {
    if (!p || !p.months || p.months < 2) return '';
    if (+p.lastAmount === +p.monthly) return '';
    return 'القسط الأخير ' + U.egp(p.lastAmount);
  }

  w.CALC = { plan: plan, schedule: schedule, orderStats: orderStats, incomeShare: incomeShare, lastNote: lastNote };
})(window);

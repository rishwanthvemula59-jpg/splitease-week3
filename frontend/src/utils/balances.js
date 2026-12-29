export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function computeBalances(members, expenses) {
  const total = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
  const count = members.length;
  const share = count > 0 ? total / count : 0;

  const paidMap = {};
  members.forEach((m) => {
    paidMap[m] = 0;
  });

  expenses.forEach((exp) => {
    if (paidMap[exp.paidBy] !== undefined) {
      paidMap[exp.paidBy] += Number(exp.amount || 0);
    }
  });

  const rows = members.map((member) => {
    const paid = Math.round(paidMap[member] * 100) / 100;
    const balance = Math.round((paid - share) * 100) / 100;
    return { member, paid, share, balance };
  });

  // Greedy settlement calculation
  const creditors = rows
    .filter((r) => r.balance > 0.01)
    .map((r) => ({ member: r.member, amount: r.balance }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = rows
    .filter((r) => r.balance < -0.01)
    .map((r) => ({ member: r.member, amount: -r.balance }))
    .sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].amount, creditors[j].amount);
    const rounded = Math.round(transfer * 100) / 100;
    if (rounded > 0) {
      settlements.push({
        from: debtors[i].member,
        to: creditors[j].member,
        amount: rounded,
      });
    }
    debtors[i].amount -= transfer;
    creditors[j].amount -= transfer;
    if (debtors[i].amount < 0.01) i += 1;
    if (creditors[j].amount < 0.01) j += 1;
  }

  return { total, share, rows, settlements };
}

const r2 = (n) => Math.round(n * 100) / 100;

// Balances are always *computed* from the ledger, never stored, so deleting
// or editing a transaction can never leave a wrong balance behind.
//   credit / repaid  -> money in
//   expense / lent   -> money out (lent = paid on someone else's behalf)
export function summarize(cluster, txns) {
  const s = { credited: 0, spent: 0, lent: 0, repaid: 0, cash: 0, account: 0 };
  const move = (method, amount) => {
    const key = method === "cash" ? "cash" : "account";
    s[key] = r2(s[key] + amount);
  };

  const opening = cluster.balance || 0;
  s.credited = opening;
  move(cluster.openingMethod, opening);

  for (const t of txns) {
    const type = t.type || "expense";
    if (type === "credit") { s.credited = r2(s.credited + t.amount); move(t.method, t.amount); }
    else if (type === "repaid") { s.repaid = r2(s.repaid + t.amount); move(t.method, t.amount); }
    else if (type === "lent") { s.lent = r2(s.lent + t.amount); move(t.method, -t.amount); }
    else { s.spent = r2(s.spent + t.amount); move(t.method, -t.amount); }
  }
  s.balance = r2(s.cash + s.account);
  return s;
}

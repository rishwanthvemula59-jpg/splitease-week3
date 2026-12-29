import { computeBalances, formatCurrency } from '../utils/balances';

export default function BalanceSummary({ members, expenses }) {
  const { total, share, rows, settlements } = computeBalances(members, expenses);

  return (
    <section className="card">
      <div className="card-header">
        <h2>Balances & Settlements</h2>
        <div className="summary-stats">
          <span className="stat-chip">
            Total: <strong>{formatCurrency(total)}</strong>
          </span>
          <span className="stat-chip">
            Per person: <strong>{formatCurrency(share)}</strong>
          </span>
        </div>
      </div>

      <div className="balance-grid">
        {rows.map((row) => {
          const statusClass =
            row.balance > 0.01 ? 'positive' : row.balance < -0.01 ? 'negative' : 'settled';
          const statusLabel =
            row.balance > 0.01
              ? `Gets back ${formatCurrency(row.balance)}`
              : row.balance < -0.01
              ? `Owes ${formatCurrency(-row.balance)}`
              : 'Settled up';

          return (
            <div key={row.member} className={`balance-item ${statusClass}`}>
              <div className="balance-member">{row.member}</div>
              <div className="balance-paid">Paid {formatCurrency(row.paid)}</div>
              <div className={`balance-net ${statusClass}`}>{statusLabel}</div>
            </div>
          );
        })}
      </div>

      <div className="settlements-box">
        <h3>Suggested settlements</h3>
        {settlements.length === 0 ? (
          <p className="muted">
            {expenses.length === 0
              ? 'Add an expense to see who owes whom.'
              : 'Everyone is all settled up!'}
          </p>
        ) : (
          <ul className="settlements-list">
            {settlements.map((s, idx) => (
              <li key={`${s.from}-${s.to}-${idx}`}>
                <strong>{s.from}</strong> pays <strong>{s.to}</strong>{' '}
                <span className="settlement-amount">{formatCurrency(s.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

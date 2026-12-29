import { formatCurrency } from '../utils/balances';

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ExpenseList({ expenses, onEdit, onDelete, deletingId }) {
  return (
    <section className="card">
      <div className="card-header">
        <h2>Expenses ({expenses.length})</h2>
      </div>

      {expenses.length === 0 ? (
        <div className="empty-state">
          <p>No expenses in this group yet.</p>
          <p className="muted">Use the form above to record your first shared expense.</p>
        </div>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => (
            <li key={expense._id} className="expense-row">
              <div className="expense-info">
                <div className="expense-title">{expense.description}</div>
                <div className="expense-meta">
                  Paid by <strong>{expense.paidBy}</strong>
                  {expense.date ? ` · ${formatDate(expense.date)}` : ''}
                </div>
              </div>

              <div className="expense-right">
                <span className="expense-amount">{formatCurrency(expense.amount)}</span>
                <div className="expense-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(expense)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(expense._id)}
                    disabled={deletingId === expense._id}
                  >
                    {deletingId === expense._id ? '...' : 'Delete'}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

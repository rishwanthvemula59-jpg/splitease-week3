import { useEffect, useState } from 'react';

function toDateInputValue(value) {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return parsed.toISOString().slice(0, 10);
}

export default function ExpenseForm({ members, editingExpense, onSubmit, onCancelEdit }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(members[0] || '');
  const [date, setDate] = useState(toDateInputValue());
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description);
      setAmount(String(editingExpense.amount));
      setPaidBy(editingExpense.paidBy);
      setDate(toDateInputValue(editingExpense.date));
      setError('');
    } else {
      setDescription('');
      setAmount('');
      setPaidBy((prev) => (members.includes(prev) ? prev : members[0] || ''));
      setDate(toDateInputValue());
    }
  }, [editingExpense, members]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedDesc = description.trim();
    const numericAmount = Number(amount);

    if (!trimmedDesc) {
      setError('Please enter a description for the expense.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter an amount greater than 0.');
      return;
    }
    if (!paidBy || !members.includes(paidBy)) {
      setError('Please choose a valid group member who paid.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        description: trimmedDesc,
        amount: numericAmount,
        paidBy,
        date,
      });
      if (!editingExpense) {
        setDescription('');
        setAmount('');
        setDate(toDateInputValue());
      }
    } catch (err) {
      setError(err.message || 'Could not save expense.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2>{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>
        {editingExpense && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelEdit}>
            Cancel edit
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="expense-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="exp-desc">Description</label>
          <input
            id="exp-desc"
            type="text"
            placeholder="e.g. Dinner, Cab ride, Groceries"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={120}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="exp-amount">Amount (₹)</label>
          <input
            id="exp-amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="exp-paidby">Paid by</label>
          <select
            id="exp-paidby"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            required
          >
            {members.map((member) => (
              <option key={member} value={member}>
                {member}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="exp-date">Date</label>
          <input
            id="exp-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? editingExpense
                ? 'Saving...'
                : 'Adding...'
              : editingExpense
              ? 'Save changes'
              : 'Add expense'}
          </button>
        </div>
      </form>
    </section>
  );
}

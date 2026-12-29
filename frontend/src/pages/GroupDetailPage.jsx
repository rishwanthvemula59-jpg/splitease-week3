import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import BalanceSummary from '../components/BalanceSummary';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';

export default function GroupDetailPage({ group: initialGroup, onBack, onGroupUpdated }) {
  const [group, setGroup] = useState(initialGroup);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingExpense, setEditingExpense] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Stretch: rename group & add member
  const [showManage, setShowManage] = useState(false);
  const [renameValue, setRenameValue] = useState(initialGroup.name);
  const [newMember, setNewMember] = useState('');
  const [manageError, setManageError] = useState('');
  const [manageMessage, setManageMessage] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  useEffect(() => {
    setGroup(initialGroup);
    setRenameValue(initialGroup.name);
  }, [initialGroup]);

  useEffect(() => {
    let active = true;

    async function fetchExpenses() {
      setLoading(true);
      setError('');
      try {
        const [freshGroup, data] = await Promise.all([
          apiRequest(`/groups/${initialGroup._id}`),
          apiRequest(`/groups/${initialGroup._id}/expenses`),
        ]);
        if (active) {
          setGroup(freshGroup);
          setRenameValue(freshGroup.name);
          setExpenses(data);
        }
      } catch (err) {
        if (active && err.status !== 401) {
          setError(err.message || 'Could not load expenses for this group.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchExpenses();
    return () => {
      active = false;
    };
  }, [initialGroup._id]);

  async function handleSaveExpense(payload) {
    if (editingExpense) {
      const updated = await apiRequest(`/groups/${group._id}/expenses/${editingExpense._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setExpenses((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      setEditingExpense(null);
    } else {
      const created = await apiRequest(`/groups/${group._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setExpenses((prev) => [created, ...prev]);
    }
  }

  async function handleDeleteExpense(expenseId) {
    setDeletingId(expenseId);
    setError('');
    try {
      await apiRequest(`/groups/${group._id}/expenses/${expenseId}`, {
        method: 'DELETE',
      });
      setExpenses((prev) => prev.filter((e) => e._id !== expenseId));
      if (editingExpense && editingExpense._id === expenseId) {
        setEditingExpense(null);
      }
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Could not delete expense.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleRenameGroup(e) {
    e.preventDefault();
    setManageError('');
    setManageMessage('');
    if (renameValue.trim().length < 2) {
      setManageError('Group name must be at least 2 characters long.');
      return;
    }

    setSavingGroup(true);
    try {
      const updated = await apiRequest(`/groups/${group._id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      setGroup(updated);
      onGroupUpdated(updated);
      setManageMessage('Group name updated.');
    } catch (err) {
      if (err.status !== 401) {
        setManageError(err.message || 'Could not rename group.');
      }
    } finally {
      setSavingGroup(false);
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setManageError('');
    setManageMessage('');
    const trimmed = newMember.trim();
    if (!trimmed) {
      setManageError('Please enter a member name.');
      return;
    }

    setSavingGroup(true);
    try {
      const updated = await apiRequest(`/groups/${group._id}`, {
        method: 'PUT',
        body: JSON.stringify({ newMember: trimmed }),
      });
      setGroup(updated);
      onGroupUpdated(updated);
      setNewMember('');
      setManageMessage(`${trimmed} added to the group.`);
    } catch (err) {
      if (err.status !== 401) {
        setManageError(err.message || 'Could not add member.');
      }
    } finally {
      setSavingGroup(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="detail-top-bar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          ← Back to groups
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setShowManage((prev) => !prev);
            setManageError('');
            setManageMessage('');
          }}
        >
          {showManage ? 'Close settings' : 'Group settings'}
        </button>
      </div>

      <section className="page-heading">
        <div>
          <h1>{group.name}</h1>
          <div className="member-chips">
            {group.members.map((member) => (
              <span key={member} className="chip">
                {member}
              </span>
            ))}
          </div>
        </div>
      </section>

      {showManage && (
        <section className="card">
          <div className="card-header">
            <h2>Manage Group</h2>
          </div>

          {manageError && <div className="alert alert-error">{manageError}</div>}
          {manageMessage && <div className="alert alert-success">{manageMessage}</div>}

          <div className="manage-grid">
            <form className="inline-form" onSubmit={handleRenameGroup}>
              <div className="field field-grow">
                <label htmlFor="rename-group">Rename group</label>
                <input
                  id="rename-group"
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  maxLength={80}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingGroup}>
                Save name
              </button>
            </form>

            <form className="inline-form" onSubmit={handleAddMember}>
              <div className="field field-grow">
                <label htmlFor="add-member">Add member ({group.members.length}/6)</label>
                <input
                  id="add-member"
                  type="text"
                  placeholder="e.g. Neha"
                  value={newMember}
                  onChange={(e) => setNewMember(e.target.value)}
                  disabled={group.members.length >= 6}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={savingGroup || group.members.length >= 6}
              >
                Add member
              </button>
            </form>
          </div>
        </section>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <section className="card">
          <p className="muted">Loading group expenses...</p>
        </section>
      ) : (
        <>
          <BalanceSummary members={group.members} expenses={expenses} />

          <ExpenseForm
            members={group.members}
            editingExpense={editingExpense}
            onSubmit={handleSaveExpense}
            onCancelEdit={() => setEditingExpense(null)}
          />

          <ExpenseList
            expenses={expenses}
            onEdit={setEditingExpense}
            onDelete={handleDeleteExpense}
            deletingId={deletingId}
          />
        </>
      )}
    </div>
  );
}

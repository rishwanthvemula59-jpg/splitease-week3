import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function GroupsPage({ onOpenGroup }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Create group form state
  const [groupName, setGroupName] = useState('');
  const [membersText, setMembersText] = useState('');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchGroups() {
      try {
        const data = await apiRequest('/groups');
        if (active) {
          setGroups(data);
        }
      } catch (err) {
        if (active && err.status !== 401) {
          setError(err.message || 'Could not load your groups.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchGroups();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateGroup(e) {
    e.preventDefault();
    setFormError('');

    const trimmedName = groupName.trim();
    const members = membersText
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    if (trimmedName.length < 2) {
      setFormError('Group name must be at least 2 characters long.');
      return;
    }
    if (members.length < 2 || members.length > 6) {
      setFormError('Enter between 2 and 6 member names separated by commas.');
      return;
    }
    const lower = members.map((m) => m.toLowerCase());
    if (new Set(lower).size !== lower.length) {
      setFormError('Member names must be unique within a group.');
      return;
    }

    setCreating(true);
    try {
      const created = await apiRequest('/groups', {
        method: 'POST',
        body: JSON.stringify({ name: trimmedName, members }),
      });
      setGroups((prev) => [created, ...prev]);
      setGroupName('');
      setMembersText('');
    } catch (err) {
      if (err.status !== 401) {
        setFormError(err.message || 'Could not create group.');
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteGroup(groupId, name) {
    const confirmed = window.confirm(
      `Delete "${name}" and all of its expenses? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(groupId);
    setError('');
    try {
      await apiRequest(`/groups/${groupId}`, { method: 'DELETE' });
      setGroups((prev) => prev.filter((g) => g._id !== groupId));
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Could not delete group.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>Your Groups</h1>
          <p className="muted">Only you can see and manage the groups listed here.</p>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Create a New Group</h2>
        </div>

        {formError && <div className="alert alert-error">{formError}</div>}

        <form className="group-form" onSubmit={handleCreateGroup}>
          <div className="field">
            <label htmlFor="group-name">Group name</label>
            <input
              id="group-name"
              type="text"
              placeholder="e.g. Goa Trip, Flat 4B"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={80}
              required
            />
          </div>

          <div className="field field-grow">
            <label htmlFor="group-members">Members (2 to 6, comma-separated)</label>
            <input
              id="group-members"
              type="text"
              placeholder="e.g. Aarav, Priya, Rohan"
              value={membersText}
              onChange={(e) => setMembersText(e.target.value)}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create group'}
            </button>
          </div>
        </form>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="card">
        <div className="card-header">
          <h2>Groups ({groups.length})</h2>
        </div>

        {loading ? (
          <p className="muted">Loading your groups...</p>
        ) : groups.length === 0 ? (
          <div className="empty-state">
            <p>You have no groups yet.</p>
            <p className="muted">Create your first group above to start splitting expenses.</p>
          </div>
        ) : (
          <div className="groups-grid">
            {groups.map((group) => (
              <article key={group._id} className="group-card">
                <div className="group-card-body">
                  <h3>{group.name}</h3>
                  <div className="member-chips">
                    {group.members.map((member) => (
                      <span key={member} className="chip">
                        {member}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="group-card-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenGroup(group)}
                  >
                    Open group
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteGroup(group._id, group.name)}
                    disabled={deletingId === group._id}
                  >
                    {deletingId === group._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

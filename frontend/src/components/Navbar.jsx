import { useAuth } from '../context/AuthContext';

export default function Navbar({ onGoHome }) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button type="button" className="brand" onClick={onGoHome}>
          <span className="brand-mark">₹</span>
          <span>SplitEasy</span>
        </button>

        {user && (
          <div className="navbar-actions">
            <span className="user-pill" title={user.email}>
              <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span className="user-name">{user.name}</span>
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => logout('')}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

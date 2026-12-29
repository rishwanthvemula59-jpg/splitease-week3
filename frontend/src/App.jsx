import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';

function AppShell() {
  const { user, loading } = useAuth();
  const [selectedGroup, setSelectedGroup] = useState(null);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p className="muted">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="app-layout">
      <Navbar onGoHome={() => setSelectedGroup(null)} />
      <main className="container">
        {selectedGroup ? (
          <GroupDetailPage
            group={selectedGroup}
            onBack={() => setSelectedGroup(null)}
            onGroupUpdated={(updated) => setSelectedGroup(updated)}
          />
        ) : (
          <GroupsPage onOpenGroup={(group) => setSelectedGroup(group)} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

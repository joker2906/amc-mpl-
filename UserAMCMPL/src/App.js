import React from 'react';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import AMCPlans from './components/AMCPlans';
import MPLPlans from './components/MPLPlans';
import AdminApprovals from './components/AdminApprovals';

function App() {
  const [currentView, setCurrentView] = React.useState('dashboard');
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setIsLoggedIn(true);
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setIsLoggedIn(true);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setIsLoggedIn(false);
    setUser(null);
    setCurrentView('dashboard');
  };

  if (!isLoggedIn) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'amc':
        return <AMCPlans onNavigate={setCurrentView} />;
      case 'mpl':
        return <MPLPlans onNavigate={setCurrentView} />;
      case 'admin-approvals':
        return user?.role === 'admin' ? <AdminApprovals onNavigate={setCurrentView} /> : <Dashboard onNavigate={setCurrentView} user={user} />;
      default:
        return <Dashboard onNavigate={setCurrentView} user={user} />;
    }
  };

  return (
    <div style={styles.app}>
      <div style={styles.navbar}>
        <div style={styles.navLeft}>
          <h2 style={styles.appTitle}>AMC MPL Management</h2>
        </div>
        <div style={styles.navRight}>
          <span style={styles.userInfo}>
            {user?.full_name || user?.username} 
            <span style={{
              ...styles.roleBadge,
              backgroundColor: user?.role === 'admin' ? '#e74c3c' : '#3498db'
            }}>
              {user?.role?.toUpperCase()}
            </span>
          </span>
          <button onClick={handleLogout} style={styles.logoutBtn}>
            Logout
          </button>
        </div>
      </div>
      <div style={styles.content}>
        {renderView()}
      </div>
    </div>
  );
}

const styles = {
  app: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    backgroundColor: '#f5f5f5',
    minHeight: '100vh'
  },
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2c3e50',
    color: 'white',
    padding: '15px 30px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
  },
  navLeft: {
    display: 'flex',
    alignItems: 'center'
  },
  appTitle: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold'
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px'
  },
  userInfo: {
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  roleBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'white'
  },
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.3s'
  },
  content: {
    padding: '20px'
  }
};

export default App;
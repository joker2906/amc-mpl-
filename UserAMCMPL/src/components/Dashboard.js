import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Dashboard = ({ onNavigate, user }) => {
  const [amcPlans, setAmcPlans] = useState([]);
  const [mplPlans, setMplPlans] = useState([]);
  const [adminStats, setAdminStats] = useState({
    amcPending: 0,
    amcApproved: 0,
    amcRejected: 0,
    mplPending: 0,
    mplApproved: 0,
    mplRejected: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (user?.role === 'admin') {
        // Fetch admin stats
        const [amcPending, amcApproved, amcRejected, mplPending, mplApproved, mplRejected] = await Promise.all([
          api.getPendingAMCPlans().catch(() => []),
          api.getApprovedAMCPlans().catch(() => []),
          api.getRejectedAMCPlans().catch(() => []),
          api.getPendingMPLPlans().catch(() => []),
          api.getApprovedMPLPlans().catch(() => []),
          api.getRejectedMPLPlans().catch(() => [])
        ]);
        setAdminStats({
          amcPending: amcPending.length,
          amcApproved: amcApproved.length,
          amcRejected: amcRejected.length,
          mplPending: mplPending.length,
          mplApproved: mplApproved.length,
          mplRejected: mplRejected.length
        });
      } else {
        // Fetch user plans
        const [amc, mpl] = await Promise.all([
          api.getAMCPlans(),
          api.getMPLPlans()
        ]);
        setAmcPlans(amc);
        setMplPlans(mpl);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const totalSavings = amcPlans.reduce((sum, plan) => sum + (plan.savings || 0), 0);
  const pendingApprovals = [...amcPlans, ...mplPlans].filter(p => p.approval_status === 'pending').length;

  const userStats = {
    amcPlans: amcPlans.length,
    mplPlans: mplPlans.length,
    totalSavings: totalSavings,
    pendingApprovals: pendingApprovals
  };

  const alerts = [
    { type: 'warning', message: `You have ${pendingApprovals} plans pending admin approval`, action: 'View' },
    { type: 'info', message: `Total savings: ₹${totalSavings.toLocaleString()}`, action: 'Details' }
  ];

  const quickActions = [
    { icon: '🛠️', label: 'Raise Service', onClick: () => console.log('Opening service request...') },
    { icon: '📹', label: 'Upload Video', onClick: () => console.log('Opening video upload...') },
    { icon: '📄', label: 'Documents', onClick: () => console.log('Opening documents...') }
  ];

  // For admin users, show only approvals
  if (user?.role === 'admin') {
    return (
      <div style={styles.dashboard}>
        <div style={styles.header}>
          <h1 style={styles.title}>👤 Welcome, {user?.full_name || user?.username}!</h1>
          <div style={styles.navTabs}>
            <button style={styles.tabActive}>Dashboard</button>
            <button style={styles.tab} onClick={() => onNavigate('admin-approvals')}>Approvals</button>
          </div>
        </div>

        {loading && <div style={styles.loading}>Loading dashboard data...</div>}
        {error && <div style={styles.errorMessage}>{error}</div>}

        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>📊 AMC PLANS STATUS</h2>
          <div style={styles.statsGrid}>
            <div style={{...styles.statCard, borderLeftColor: '#f39c12'}}>
              <div style={styles.statValue}>{adminStats.amcPending}</div>
              <div style={styles.statLabel}>Pending</div>
              <div style={{...styles.statStatus, backgroundColor: '#fff3e0', color: '#f39c12'}}>Awaiting</div>
            </div>
            <div style={{...styles.statCard, borderLeftColor: '#27ae60'}}>
              <div style={styles.statValue}>{adminStats.amcApproved}</div>
              <div style={styles.statLabel}>Approved</div>
              <div style={{...styles.statStatus, backgroundColor: '#d4edda', color: '#27ae60'}}>Active</div>
            </div>
            <div style={{...styles.statCard, borderLeftColor: '#e74c3c'}}>
              <div style={styles.statValue}>{adminStats.amcRejected}</div>
              <div style={styles.statLabel}>Rejected</div>
              <div style={{...styles.statStatus, backgroundColor: '#f8d7da', color: '#e74c3c'}}>Declined</div>
            </div>
          </div>
        </div>

        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>📊 MPL PLANS STATUS</h2>
          <div style={styles.statsGrid}>
            <div style={{...styles.statCard, borderLeftColor: '#f39c12'}}>
              <div style={styles.statValue}>{adminStats.mplPending}</div>
              <div style={styles.statLabel}>Pending</div>
              <div style={{...styles.statStatus, backgroundColor: '#fff3e0', color: '#f39c12'}}>Awaiting</div>
            </div>
            <div style={{...styles.statCard, borderLeftColor: '#27ae60'}}>
              <div style={styles.statValue}>{adminStats.mplApproved}</div>
              <div style={styles.statLabel}>Approved</div>
              <div style={{...styles.statStatus, backgroundColor: '#d4edda', color: '#27ae60'}}>Active</div>
            </div>
            <div style={{...styles.statCard, borderLeftColor: '#e74c3c'}}>
              <div style={styles.statValue}>{adminStats.mplRejected}</div>
              <div style={styles.statLabel}>Rejected</div>
              <div style={{...styles.statStatus, backgroundColor: '#f8d7da', color: '#e74c3c'}}>Declined</div>
            </div>
          </div>
        </div>

        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>📋 MANAGEMENT</h2>
          <button 
            onClick={() => onNavigate('admin-approvals')}
            style={styles.approvalBtn}
          >
            Go to Approvals Panel →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.dashboard}>
      {/* Header */}
      <div style={styles.header}>
        <h1 style={styles.title}>👤 Welcome, {user?.full_name || user?.username}!</h1>
        <div style={styles.navTabs}>
          <button style={styles.tabActive}>Dashboard</button>
          <button style={styles.tab} onClick={() => onNavigate('amc')}>AMC Plans</button>
          <button style={styles.tab} onClick={() => onNavigate('mpl')}>MPL Plans</button>
        </div>
      </div>

      {loading && <div style={styles.loading}>Loading dashboard data...</div>}
      {error && <div style={styles.errorMessage}>{error}</div>}

      {/* Quick Stats */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>📊 QUICK STATS</h2>
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{userStats.amcPlans}</div>
            <div style={styles.statLabel}>AMC Plans</div>
            <div style={styles.statStatus}>Active</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{userStats.mplPlans}</div>
            <div style={styles.statLabel}>MPL Plans</div>
            <div style={styles.statStatus}>Active</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>₹{userStats.totalSavings.toLocaleString()}</div>
            <div style={styles.statLabel}>Savings</div>
            <div style={styles.statStatus}>Total</div>
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>🔔 RECENT ALERTS</h2>
        <div style={styles.alertsList}>
          {alerts.map((alert, index) => (
            <div key={index} style={{...styles.alertItem, ...styles[alert.type]}}>
              <span style={styles.alertMessage}>{alert.message}</span>
              <button style={styles.alertAction}>{alert.action}</button>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>🎯 QUICK ACTIONS</h2>
        <div style={styles.actionsGrid}>
          {quickActions.map((action, index) => (
            <button key={index} style={styles.actionBtn} onClick={action.onClick}>
              <span style={styles.actionIcon}>{action.icon}</span>
              <span style={styles.actionLabel}>{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const styles = {
  dashboard: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    backgroundColor: '#f8f9fa',
    minHeight: '100vh'
  },
  header: {
    marginBottom: '30px'
  },
  title: {
    color: '#2c3e50',
    marginBottom: '20px',
    fontSize: '2rem',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  navTabs: {
    display: 'flex',
    gap: '10px',
    borderBottom: '2px solid #e0e0e0',
    paddingBottom: '10px'
  },
  tab: {
    padding: '12px 24px',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    borderRadius: '8px 8px 0 0',
    fontSize: '16px',
    color: '#666',
    fontWeight: '500',
    transition: 'all 0.3s ease'
  },
  tabActive: {
    padding: '12px 24px',
    border: 'none',
    backgroundColor: '#1976d2',
    color: 'white',
    cursor: 'pointer',
    borderRadius: '8px 8px 0 0',
    fontSize: '16px',
    fontWeight: '600',
    boxShadow: '0 2px 8px rgba(25, 118, 210, 0.3)'
  },
  section: {
    backgroundColor: 'white',
    padding: '25px',
    borderRadius: '12px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    border: '1px solid #e1e5e9'
  },
  sectionTitle: {
    color: '#2c3e50',
    marginBottom: '20px',
    fontSize: '1.5rem',
    fontWeight: '600'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px'
  },
  statCard: {
    backgroundColor: '#f8f9fa',
    padding: '25px',
    borderRadius: '12px',
    textAlign: 'center',
    border: '1px solid #e1e5e9',
    borderLeft: '4px solid #1976d2',
    transition: 'all 0.3s ease',
    cursor: 'pointer'
  },
  statValue: {
    fontSize: '2.5rem',
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: '8px'
  },
  statLabel: {
    fontSize: '16px',
    color: '#6c757d',
    marginBottom: '8px',
    fontWeight: '500'
  },
  statStatus: {
    fontSize: '14px',
    color: '#28a745',
    fontWeight: '600',
    backgroundColor: '#d4edda',
    padding: '4px 12px',
    borderRadius: '20px',
    display: 'inline-block'
  },
  alertsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  alertItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px',
    borderRadius: '8px',
    borderLeft: '4px solid #ffa000'
  },
  warning: {
    backgroundColor: '#fff3e0',
    borderLeftColor: '#ffa000'
  },
  payment: {
    backgroundColor: '#e8f5e8',
    borderLeftColor: '#4caf50'
  },
  success: {
    backgroundColor: '#e3f2fd',
    borderLeftColor: '#1976d2'
  },
  alertMessage: {
    fontSize: '14px',
    color: '#333'
  },
  alertAction: {
    backgroundColor: '#1976d2',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  actionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '20px'
  },
  actionBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '30px 20px',
    backgroundColor: '#f8f9fa',
    border: '2px dashed #dee2e6',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    minHeight: '120px'
  },
  actionIcon: {
    fontSize: '2rem',
    marginBottom: '12px'
  },
  actionLabel: {
    fontSize: '16px',
    color: '#495057',
    fontWeight: '600'
  },
  approvalBtn: {
    padding: '20px 40px',
    backgroundColor: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    width: '100%',
    transition: 'all 0.3s ease'
  },
  loading: {
    textAlign: 'center',
    padding: '40px',
    fontSize: '16px',
    color: '#666',
    backgroundColor: 'white',
    borderRadius: '8px',
    marginBottom: '20px'
  },
  errorMessage: {
    backgroundColor: '#fee',
    color: '#c33',
    padding: '12px',
    borderRadius: '6px',
    marginBottom: '20px',
    border: '1px solid #fcc'
  }
};

// Add hover effects
const addHoverEffects = () => {
  const style = document.createElement('style');
  style.textContent = `
    [style*="statCard"]:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      border-color: #1976d2;
    }
    
    [style*="actionBtn"]:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      border-color: #1976d2;
      background-color: #e3f2fd;
    }
    
    [style*="tab"]:hover:not([style*="tabActive"]) {
      background-color: #e3f2fd;
      color: #1976d2;
    }
    
    [style*="alertAction"]:hover {
      background-color: #1565c0;
      transform: translateY(-1px);
    }
  `;
  document.head.appendChild(style);
};

// Initialize hover effects
if (typeof document !== 'undefined') {
  addHoverEffects();
}

export default Dashboard;
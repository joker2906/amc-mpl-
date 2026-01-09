import React, { useState } from 'react';
import api from '../services/api';

function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!username || !password) {
        setError('Please enter both username and password');
        setLoading(false);
        return;
      }

      const response = await api.login(username, password);
      
      // Store user info along with token
      localStorage.setItem('user', JSON.stringify({
        id: response.user.id,
        username: response.user.username,
        email: response.user.email,
        role: response.user.role,
        full_name: response.user.full_name
      }));

      onLoginSuccess(response.user);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillAdminCredentials = () => {
    setUsername('admin');
    setPassword('Admin@123');
  };

  const fillUserCredentials = () => {
    setUsername('testuser');
    setPassword('Test@123');
  };

  return (
    <div style={styles.container}>
      <div style={styles.loginBox}>
        <h1 style={styles.title}>AMC MPL Management</h1>
        <p style={styles.subtitle}>Login to your account</p>

        {error && <div style={styles.errorMessage}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              style={styles.input}
              disabled={loading}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Password</label>
            <div style={styles.passwordWrapper}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={styles.passwordInput}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={styles.toggleBtn}
                disabled={loading}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            style={{
              ...styles.loginBtn,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div style={styles.divider}>Test Credentials</div>

        <div style={styles.testCredentials}>
          <div style={styles.credentialBox}>
            <h3 style={styles.roleTitle}>👨‍💼 Admin</h3>
            <p style={styles.credText}>Username: <strong>admin</strong></p>
            <p style={styles.credText}>Password: <strong>Admin@123</strong></p>
            <button
              onClick={fillAdminCredentials}
              style={styles.fillBtn}
              disabled={loading}
            >
              Use Admin
            </button>
          </div>

          <div style={styles.credentialBox}>
            <h3 style={styles.roleTitle}>👤 Regular User</h3>
            <p style={styles.credText}>Username: <strong>testuser</strong></p>
            <p style={styles.credText}>Password: <strong>Test@123</strong></p>
            <button
              onClick={fillUserCredentials}
              style={styles.fillBtn}
              disabled={loading}
            >
              Use User
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f0f2f5',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  loginBox: {
    backgroundColor: 'white',
    borderRadius: '12px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    padding: '40px',
    width: '100%',
    maxWidth: '450px'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#2c3e50',
    margin: '0 0 8px 0',
    textAlign: 'center'
  },
  subtitle: {
    fontSize: '14px',
    color: '#7f8c8d',
    textAlign: 'center',
    margin: '0 0 30px 0'
  },
  errorMessage: {
    backgroundColor: '#fee',
    color: '#c33',
    padding: '12px',
    borderRadius: '6px',
    marginBottom: '20px',
    fontSize: '14px',
    border: '1px solid #fcc'
  },
  form: {
    marginBottom: '30px'
  },
  formGroup: {
    marginBottom: '20px'
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#2c3e50'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box',
    transition: 'border-color 0.3s',
    fontFamily: 'inherit'
  },
  passwordWrapper: {
    position: 'relative',
    display: 'flex'
  },
  passwordInput: {
    width: '100%',
    padding: '12px',
    paddingRight: '40px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box',
    fontFamily: 'inherit'
  },
  toggleBtn: {
    position: 'absolute',
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '18px',
    padding: '0'
  },
  loginBtn: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  divider: {
    textAlign: 'center',
    fontSize: '13px',
    color: '#7f8c8d',
    margin: '25px 0',
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  testCredentials: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '15px'
  },
  credentialBox: {
    backgroundColor: '#f8f9fa',
    border: '1px solid #e9ecef',
    borderRadius: '8px',
    padding: '15px',
    textAlign: 'center'
  },
  roleTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#2c3e50',
    margin: '0 0 10px 0'
  },
  credText: {
    fontSize: '12px',
    color: '#555',
    margin: '6px 0',
    wordBreak: 'break-all'
  },
  fillBtn: {
    width: '100%',
    marginTop: '10px',
    padding: '8px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  }
};

export default LoginPage;

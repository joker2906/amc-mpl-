import React, { useState, useEffect } from 'react';
import api from '../services/api';

// Toast notification component
const Toast = ({ message, type, onClose }) => (
  <div style={{
    ...styles.toast,
    ...(type === 'success' ? styles.toastSuccess : 
         type === 'error' ? styles.toastError : styles.toastInfo)
  }}>
    <span>{message}</span>
    <button onClick={onClose} style={styles.toastClose}>×</button>
  </div>
);

const MPLPlans = ({ onNavigate }) => {
  const [hoveredCard, setHoveredCard] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [mplPlans, setMplPlans] = useState([]);
  const [approvingId, setApprovingId] = useState(null);
  const [formData, setFormData] = useState({
    serviceType: 'repair',
    description: '',
    preferredDate: '',
    videoDescription: ''
  });

  useEffect(() => {
    fetchMPLPlans();
  }, []);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 3000);
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const fetchMPLPlans = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMPLPlans();
      const enhancedPlans = data.map(plan => ({
        ...plan,
        monthlyAmount: plan.monthly_amount || 0,
        supportCoverage: plan.support_coverage || 50,
        daysCompleted: plan.days_completed || 0,
        totalDays: 365,
        paymentDue: plan.payment_due || false,
        status: plan.approval_status === 'approved' ? 'Active' : 
                plan.approval_status === 'pending' ? 'Pending Approval' : 'Rejected',
        expiryDate: plan.expiry_date ? new Date(plan.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A',
        purchaseDate: plan.purchase_date ? new Date(plan.purchase_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A',
        category: plan.category || 'General'
      }));
      setMplPlans(enhancedPlans);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredPlans = mplPlans
    .filter(plan => {
      const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          plan.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && plan.status === 'Active') ||
                           (filterStatus === 'payment-due' && plan.paymentDue);
      return matchesSearch && matchesStatus;
    });

  const handleCardHover = (index) => {
    setHoveredCard(index);
  };

  const handleCardLeave = () => {
    setHoveredCard(null);
  };

  const handleShowDetails = (plan) => {
    setSelectedPlan(plan);
    setShowDetails(true);
  };

  const handleServiceRequest = (plan) => {
    setSelectedPlan(plan);
    setShowServiceForm(true);
  };

  const handlePayment = async (plan) => {
    const res = await loadRazorpay();
    
    if (!res) {
      addToast('Razorpay SDK failed to load', 'error');
      return;
    }

    const options = {
      key: 'rzp_test_ioQq3JhLOeWxyd',
      amount: plan.monthlyAmount * 100,
      currency: 'INR',
      name: 'MPL Plans',
      description: `Payment for ${plan.name}`,
      image: '/logo.png',
      handler: function(response) {
        addToast(`Payment successful! Payment ID: ${response.razorpay_payment_id}`, 'success');
        setSelectedPlan(null);
        setShowPaymentForm(false);
        fetchMPLPlans();
      },
      prefill: {
        name: 'Customer Name',
        email: 'customer@example.com',
        contact: '9999999999'
      },
      theme: {
        color: '#1976d2'
      }
    };

    const paymentObject = new window.Razorpay(options);
    paymentObject.open();
  };

  const handleVideoUpload = (plan) => {
    setSelectedPlan(plan);
    setShowVideoForm(true);
  };

  const handleCloseModal = () => {
    setShowPaymentForm(false);
    setShowVideoForm(false);
    setShowServiceForm(false);
    setShowDetails(false);
    setSelectedPlan(null);
    setFormData({
      serviceType: 'repair',
      description: '',
      preferredDate: '',
      videoDescription: ''
    });
  };

  const handleVideoSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;

    setApprovingId(selectedPlan.id);
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      
      input.onchange = async (fileEvent) => {
        const file = fileEvent.target.files[0];
        if (file) {
          const formDataObj = new FormData();
          formDataObj.append('plan_id', selectedPlan.id);
          formDataObj.append('description', formData.videoDescription);
          formDataObj.append('video', file);
          
          try {
            await api.uploadMPLVideo(formDataObj);
            addToast(`Video uploaded successfully for ${selectedPlan.name}`, 'success');
            fetchMPLPlans();
            handleCloseModal();
          } catch (err) {
            addToast(`Failed to upload video: ${err.message}`, 'error');
          }
        }
        setApprovingId(null);
      };
      
      input.click();
    } catch (err) {
      addToast(`Failed to process video upload: ${err.message}`, 'error');
      setApprovingId(null);
    }
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;

    setApprovingId(selectedPlan.id);
    try {
      const requestData = {
        service_type: formData.serviceType,
        issue_description: formData.description
      };
      
      // Add preferred_date if provided
      if (formData.preferredDate) {
        requestData.preferred_date = new Date(formData.preferredDate).toISOString();
      }
      
      await api.createMPLServiceRequest(selectedPlan.id, requestData);
      addToast(`Service request initiated for ${selectedPlan.name}`, 'success');
      fetchMPLPlans();
      handleCloseModal();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      addToast(`Failed to create service request: ${errorMsg}`, 'error');
    } finally {
      setApprovingId(null);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div style={styles.container}>
      <button onClick={() => onNavigate('dashboard')} style={styles.backBtn}>
        ← Back to Dashboard
      </button>
      
      {/* Toast Notifications */}
      <div style={styles.toastContainer}>
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
          />
        ))}
      </div>

      <div style={styles.header}>
        <h1 style={styles.title}>🔄 MY MPL PLANS</h1>
        <p style={styles.subtitle}>Monthly Protection Plans - Affordable, Flexible Coverage</p>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.controlsSection}>
        <div style={styles.searchBar}>
          <input
            type="text"
            placeholder="🔍 Search by product name or category..."
            style={styles.searchInput}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={styles.filterSection}>
          <select
            style={styles.filterSelect}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Plans</option>
            <option value="active">Active Plans</option>
            <option value="payment-due">Payment Due</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div style={styles.loadingContainer}>
          <p>Loading your MPL plans...</p>
        </div>
      ) : (
        <>
          {/* MPL Summary Card */}
          <div style={styles.summaryCard}>
            <div style={styles.summaryHeader}>
              <h3 style={styles.summaryTitle}>MPL Summary</h3>
            </div>
            <div style={styles.summaryStats}>
              <div style={styles.summaryStat}>
                <div style={styles.statValue}>₹{mplPlans.reduce((sum, p) => sum + p.monthlyAmount, 0)}</div>
                <div style={styles.statLabel}>Total Monthly</div>
              </div>
              <div style={styles.summaryStat}>
                <div style={styles.statValue}>{mplPlans.filter(p => p.status === 'Active').length}</div>
                <div style={styles.statLabel}>Active Plans</div>
              </div>
              <div style={styles.summaryStat}>
                <div style={styles.statValue}>{mplPlans.filter(p => p.paymentDue).length}</div>
                <div style={styles.statLabel}>Due Payments</div>
              </div>
              <div style={styles.summaryStat}>
                <div style={styles.statValue}>{new Set(mplPlans.map(p => p.category)).size}</div>
                <div style={styles.statLabel}>Categories</div>
              </div>
            </div>
          </div>

          {filteredPlans.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyText}>No MPL plans found.</p>
            </div>
          ) : (
            <div style={styles.plansGrid}>
              {filteredPlans.map((plan, index) => (
            <div
              key={plan.id}
              style={{
                ...styles.planCard,
                ...(hoveredCard === index ? styles.planCardHover : {})
              }}
              onMouseEnter={() => handleCardHover(index)}
              onMouseLeave={handleCardLeave}
            >
              <div style={styles.cardHeader}>
                <div>
                  <h3 style={styles.planName}>{plan.name}</h3>
                  <p style={styles.planCategory}>{plan.category}</p>
                </div>
                <span style={{
                  ...styles.statusBadge,
                  backgroundColor: plan.status === 'Active' ? '#27ae60' :
                                  plan.paymentDue ? '#f39c12' : '#e74c3c'
                }}>
                  {plan.paymentDue ? 'Payment Due' : plan.status}
                </span>
              </div>

              <div style={styles.planDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Monthly Amount:</span>
                  <span style={styles.value}>₹{plan.monthlyAmount}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Support Coverage:</span>
                  <span style={styles.value}>{plan.supportCoverage}%</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Purchase Date:</span>
                  <span style={styles.value}>{plan.purchaseDate}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Expiry Date:</span>
                  <span style={styles.value}>{plan.expiryDate}</span>
                </div>
              </div>

              <div style={styles.progressSection}>
                <div style={styles.progressLabel}>
                  <span>Coverage Progress</span>
                  <span>{Math.round((plan.daysCompleted / plan.totalDays) * 100)}%</span>
                </div>
                <div style={styles.progressBar}>
                  <div style={{
                    ...styles.progressFill,
                    width: `${(plan.daysCompleted / plan.totalDays) * 100}%`
                  }}></div>
                </div>
                <p style={styles.progressText}>{plan.daysCompleted}/{plan.totalDays} days completed</p>
              </div>

              <div style={styles.savingsBox}>
                <span style={styles.savingsLabel}>Monthly Payment</span>
                <span style={styles.savingsValue}>₹{plan.monthlyAmount}</span>
              </div>

              <div style={styles.actionButtonsSection}>
                {plan.paymentDue ? (
                  <>
                    <button
                      style={{...styles.actionButton, backgroundColor: '#f39c12'}}
                      onClick={() => handlePayment(plan)}
                    >
                      💳 Pay Now
                    </button>
                    <button
                      style={styles.serviceButton}
                      onClick={() => handleShowDetails(plan)}
                    >
                      ℹ️ Details
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      style={styles.actionButton}
                      onClick={() => handleServiceRequest(plan)}
                      disabled={plan.status !== 'Active'}
                    >
                      🔧 Service
                    </button>
                    <button
                      style={{...styles.actionButton, backgroundColor: '#6c757d'}}
                      onClick={() => handleVideoUpload(plan)}
                      disabled={plan.status !== 'Active'}
                    >
                      📹 Video
                    </button>
                  </>
                )}
              </div>
            </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Benefits Section */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>💡 MPL Benefits</h2>
        <div style={styles.benefitsList}>
          <div style={styles.benefitItem}>✓ Monthly payment flexibility</div>
          <div style={styles.benefitItem}>✓ Support coverage decreases yearly</div>
          <div style={styles.benefitItem}>✓ Video proof for claims</div>
          <div style={styles.benefitItem}>✓ Pause/resume once per year</div>
          <div style={styles.benefitItem}>✓ 24/7 Customer support</div>
          <div style={styles.benefitItem}>✓ Quick service response</div>
        </div>
      </div>

      {/* Service Request Modal */}
      {showServiceForm && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Service Request - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <form onSubmit={handleServiceSubmit} style={styles.modalContent}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Service Type *</label>
                <select
                  name="serviceType"
                  value={formData.serviceType}
                  onChange={handleFormChange}
                  style={styles.formInput}
                >
                  <option value="repair">Repair</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="inspection">Inspection</option>
                </select>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Issue Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  required
                  style={styles.formTextarea}
                  placeholder="Describe the issue in detail..."
                  rows="4"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Preferred Service Date *</label>
                <input
                  type="date"
                  name="preferredDate"
                  value={formData.preferredDate}
                  onChange={handleFormChange}
                  required
                  style={styles.formInput}
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" style={styles.submitButton} disabled={approvingId === selectedPlan.id}>
                  {approvingId === selectedPlan.id ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentForm && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Pay Monthly Amount - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <div style={styles.modalContent}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Plan Name</label>
                <input
                  type="text"
                  value={selectedPlan.name}
                  disabled
                  style={{...styles.formInput, backgroundColor: '#f8f9fa'}}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Monthly Amount</label>
                <input
                  type="text"
                  value={`₹${selectedPlan.monthlyAmount}`}
                  disabled
                  style={{...styles.formInput, backgroundColor: '#f8f9fa'}}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Payment Method</label>
                <p style={{color: '#7f8c8d', fontSize: '14px'}}>You will be redirected to Razorpay to complete the payment securely.</p>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                  Cancel
                </button>
                <button 
                  type="button"
                  style={styles.submitButton}
                  onClick={() => handlePayment(selectedPlan)}
                  disabled={approvingId === selectedPlan.id}
                >
                  {approvingId === selectedPlan.id ? 'Processing...' : 'Pay ₹' + selectedPlan.monthlyAmount}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Upload Modal */}
      {showVideoForm && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Upload Video - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <div style={styles.modalContent}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Video Description *</label>
                <textarea
                  name="videoDescription"
                  value={formData.videoDescription}
                  onChange={handleFormChange}
                  required
                  style={styles.formTextarea}
                  placeholder="Describe the product condition and features..."
                  rows="4"
                />
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                  Cancel
                </button>
                <button 
                  type="button"
                  style={styles.submitButton}
                  onClick={handleVideoSubmit}
                  disabled={approvingId === selectedPlan.id}
                >
                  {approvingId === selectedPlan.id ? 'Uploading...' : 'Select & Upload Video'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetails && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Plan Details - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <div style={styles.modalContent}>
              <div style={styles.detailsGrid}>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Product Name</span>
                  <span style={styles.detailValue}>{selectedPlan.name}</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Category</span>
                  <span style={styles.detailValue}>{selectedPlan.category}</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Monthly Amount</span>
                  <span style={styles.detailValue}>₹{selectedPlan.monthlyAmount}</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Support Coverage</span>
                  <span style={styles.detailValue}>{selectedPlan.supportCoverage}%</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Purchase Date</span>
                  <span style={styles.detailValue}>{selectedPlan.purchaseDate}</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Expiry Date</span>
                  <span style={styles.detailValue}>{selectedPlan.expiryDate}</span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Status</span>
                  <span style={{...styles.detailValue, color: selectedPlan.status === 'Active' ? '#27ae60' : '#f39c12'}}>
                    {selectedPlan.status}
                  </span>
                </div>
                <div style={styles.detailItem}>
                  <span style={styles.detailLabel}>Coverage Progress</span>
                  <span style={styles.detailValue}>{Math.round((selectedPlan.daysCompleted / selectedPlan.totalDays) * 100)}%</span>
                </div>
              </div>

              <div style={styles.benefitsSection}>
                <h3 style={styles.benefitsTitle}>📋 Benefits</h3>
                <ul style={styles.benefitsList}>
                  <li style={styles.benefitItem}>✓ Monthly payment flexibility</li>
                  <li style={styles.benefitItem}>✓ Support coverage {selectedPlan.supportCoverage}%</li>
                  <li style={styles.benefitItem}>✓ Video proof for claims</li>
                  <li style={styles.benefitItem}>✓ Quick service response</li>
                </ul>
              </div>

              <div style={styles.modalFooter}>
                <button style={styles.cancelButton} onClick={handleCloseModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '40px 20px',
    backgroundColor: '#f5f7fa',
    minHeight: '100vh',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
  },
  backBtn: {
    padding: '8px 16px',
    backgroundColor: '#95a5a6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginBottom: '20px',
    fontSize: '14px',
    fontWeight: '600'
  },
  header: {
    marginBottom: '40px',
    textAlign: 'center'
  },
  title: {
    fontSize: '32px',
    fontWeight: '700',
    color: '#2c3e50',
    margin: '0 0 10px 0'
  },
  subtitle: {
    fontSize: '16px',
    color: '#7f8c8d',
    margin: 0
  },
  error: {
    padding: '15px',
    marginBottom: '20px',
    backgroundColor: '#e74c3c',
    color: 'white',
    borderRadius: '8px',
    fontSize: '14px'
  },
  controlsSection: {
    marginBottom: '30px',
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  searchBar: {
    display: 'flex',
    justifyContent: 'center'
  },
  searchInput: {
    width: '100%',
    maxWidth: '500px',
    padding: '12px 20px',
    fontSize: '14px',
    border: '2px solid #ecf0f1',
    borderRadius: '25px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
    outline: 'none',
    transition: 'all 0.3s ease'
  },
  filterSection: {
    display: 'flex',
    gap: '15px',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  filterSelect: {
    padding: '10px 15px',
    fontSize: '14px',
    border: '2px solid #ecf0f1',
    borderRadius: '8px',
    backgroundColor: 'white',
    cursor: 'pointer',
    outline: 'none'
  },
  plansGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
    gap: '25px',
    maxWidth: '1400px',
    margin: '0 auto'
  },
  planCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '25px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
    border: '1px solid #ecf0f1',
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    transition: 'all 0.3s ease',
    cursor: 'pointer'
  },
  planCardHover: {
    transform: 'translateY(-8px)',
    boxShadow: '0 8px 16px rgba(0, 0, 0, 0.12)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '10px'
  },
  planName: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#2c3e50',
    margin: '0 0 5px 0'
  },
  planCategory: {
    fontSize: '12px',
    color: '#7f8c8d'
  },
  statusBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '600',
    color: 'white',
    whiteSpace: 'nowrap'
  },
  planDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid #ecf0f1'
  },
  label: {
    fontSize: '12px',
    color: '#7f8c8d',
    fontWeight: '600'
  },
  value: {
    fontSize: '13px',
    color: '#2c3e50',
    fontWeight: '500'
  },
  progressSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  progressLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '12px',
    color: '#7f8c8d',
    fontWeight: '600'
  },
  progressBar: {
    width: '100%',
    height: '8px',
    backgroundColor: '#ecf0f1',
    borderRadius: '4px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3498db',
    borderRadius: '4px',
    transition: 'width 0.3s ease'
  },
  progressText: {
    fontSize: '11px',
    color: '#95a5a6',
    margin: 0,
    padding: '0 0 0 0'
  },
  savingsBox: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    backgroundColor: '#ecf7ff',
    borderRadius: '8px',
    borderLeft: '3px solid #3498db'
  },
  savingsLabel: {
    fontSize: '12px',
    color: '#7f8c8d'
  },
  savingsValue: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#27ae60'
  },
  actionButtonsSection: {
    display: 'flex',
    gap: '10px',
    marginTop: 'auto'
  },
  actionButton: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
    transition: 'all 0.3s ease'
  },
  serviceButton: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#95a5a6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
    transition: 'all 0.3s ease'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '0',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
    maxWidth: '600px',
    width: '100%',
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '25px',
    borderBottom: '1px solid #ecf0f1',
    position: 'sticky',
    top: 0,
    backgroundColor: 'white'
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#95a5a6'
  },
  modalContent: {
    padding: '25px'
  },
  formGroup: {
    marginBottom: '20px'
  },
  formInput: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box'
  },
  formTextarea: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    boxSizing: 'border-box',
    fontFamily: 'inherit'
  },
  modalFooter: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'flex-end',
    padding: '25px',
    borderTop: '1px solid #ecf0f1'
  },
  cancelButton: {
    padding: '10px 25px',
    backgroundColor: '#95a5a6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px'
  },
  submitButton: {
    padding: '10px 25px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s ease'
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '20px',
    marginBottom: '25px'
  },
  detailItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  },
  detailLabel: {
    fontSize: '12px',
    color: '#7f8c8d',
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  detailValue: {
    fontSize: '14px',
    color: '#2c3e50',
    fontWeight: '500'
  },
  benefitsSection: {
    marginBottom: '25px',
    padding: '20px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px'
  },
  benefitsTitle: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#2c3e50',
    margin: '0 0 12px 0'
  },
  benefitsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '10px'
  },
  benefitItem: {
    padding: '10px',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    color: '#333',
    fontSize: '14px'
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#7f8c8d'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    backgroundColor: 'white',
    borderRadius: '12px',
    marginTop: '20px'
  },
  emptyText: {
    fontSize: '16px',
    color: '#7f8c8d',
    margin: 0
  },
  summaryCard: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    marginBottom: '30px',
    border: '1px solid #e0e0e0'
  },
  summaryHeader: {
    marginBottom: '15px'
  },
  summaryTitle: {
    margin: '0 0 15px 0',
    color: '#333',
    fontSize: '20px'
  },
  summaryStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '20px'
  },
  summaryStat: {
    textAlign: 'center'
  },
  statValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: '5px'
  },
  statLabel: {
    fontSize: '14px',
    color: '#666'
  },
  section: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    marginTop: '30px'
  },
  sectionTitle: {
    color: '#333',
    marginBottom: '15px',
    fontSize: '18px'
  },
  // Toast Styles
  toastContainer: {
    position: 'fixed',
    top: '20px',
    right: '20px',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  toast: {
    padding: '12px 20px',
    borderRadius: '6px',
    color: 'white',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    minWidth: '300px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
  },
  toastSuccess: {
    backgroundColor: '#27ae60'
  },
  toastError: {
    backgroundColor: '#e74c3c'
  },
  toastInfo: {
    backgroundColor: '#3498db'
  },
  toastClose: {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '18px',
    cursor: 'pointer',
    marginLeft: '10px'
  }
};

export default MPLPlans;

import React, { useState, useEffect } from 'react';
import api from '../services/api';

const AMCPlans = ({ onNavigate }) => {
  const [hoveredCard, setHoveredCard] = useState(null);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showRenewForm, setShowRenewForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [showServiceTracking, setShowServiceTracking] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [amcPlans, setAmcPlans] = useState([]);
  const [selectedRenewalType, setSelectedRenewalType] = useState('medium');

  useEffect(() => {
    fetchAMCPlans();
  }, []);

  const fetchAMCPlans = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAMCPlans();
      const enhancedPlans = data.map(plan => ({
        ...plan,
        serviceRequests: plan.service_requests || [],
        serviceHistory: plan.service_history || [],
        expiring: new Date(plan.expiry_date) - new Date() < 30 * 24 * 60 * 60 * 1000,
        visits: `${plan.used_visits}/${plan.total_visits}`,
        status: plan.approval_status === 'approved' ? 'Active' : 
                plan.approval_status === 'pending' ? 'Pending Approval' : 'Rejected',
        expiryDate: new Date(plan.expiry_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        purchaseDate: new Date(plan.purchase_date || new Date()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        savings: `₹${plan.savings || 0}`
      }));
      setAmcPlans(enhancedPlans);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filter and search functionality
  const filteredPlans = amcPlans
    .filter(plan => {
      const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          plan.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          plan.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'active' && plan.status === 'Active') ||
                           (filterStatus === 'expiring' && plan.expiring);
      return matchesSearch && matchesStatus;
    });

  const handleCardHover = (index) => {
    setHoveredCard(index);
  };

  const handleCardLeave = () => {
    setHoveredCard(null);
  };

  const handleServiceRequest = (plan) => {
    setSelectedPlan(plan);
    setShowServiceForm(true);
  };

  const handleRenew = (plan) => {
    setSelectedPlan(plan);
    setShowRenewForm(true);
  };

  const handleShowDetails = (plan) => {
    setSelectedPlan(plan);
    setShowDetails(true);
  };

  const handleEnroll = () => {
    setShowEnrollForm(true);
  };

  const handleViewServiceTracking = () => {
    setShowServiceTracking(true);
  };

  const handleCloseModal = () => {
    setShowServiceForm(false);
    setShowRenewForm(false);
    setShowDetails(false);
    setShowEnrollForm(false);
    setShowServiceTracking(false);
    setSelectedPlan(null);
    setProductImagePreview(null);
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      await api.createServiceRequest(selectedPlan.id, {
        issue_description: formData.get('issueType') + ' - ' + formData.get('issueDescription'),
        preferred_date: formData.get('preferredDate'),
        emergency_service: formData.get('emergency') ? true : false,
        cost: 0
      });
      alert('Service request submitted successfully!');
      fetchAMCPlans();
      handleCloseModal();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await api.createRenewalRequest(selectedPlan.id, {
        renewal_type: selectedRenewalType,
        current_plan_id: selectedPlan.id
      });
      alert(`Renewal request (${selectedRenewalType}) submitted for admin approval!`);
      setSelectedRenewalType('medium');
      fetchAMCPlans();
      handleCloseModal();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleProductImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setProductImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      await api.createAMCPlan({
        name: formData.get('productName'),
        category: formData.get('productCategory'),
        model: formData.get('productBrand'),
        serial_no: 'SN' + Math.random().toString(36).substr(2, 9).toUpperCase(),
        purchase_date: new Date().toISOString(),
        expiry_date: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
        coverage: 'Basic Maintenance',
        savings: 0,
        total_visits: 3,
        used_visits: 0,
        status: 'active'
      });
      alert('Product enrolled successfully!');
      fetchAMCPlans();
      handleCloseModal();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleDownloadCertificate = () => {
    if (!selectedPlan) return;
    
    const certificateContent = `
      AMC CERTIFICATE
      ================
      
      Product: ${selectedPlan.name}
      Model: ${selectedPlan.model}
      Serial No: ${selectedPlan.serial_no}
      Category: ${selectedPlan.category}
      
      Purchase Date: ${selectedPlan.purchaseDate}
      Expiry Date: ${selectedPlan.expiryDate}
      Status: ${selectedPlan.status}
      
      Coverage: ${selectedPlan.coverage}
      Visits Used: ${selectedPlan.visits}
      Total Savings: ${selectedPlan.savings}
      
      Generated on: ${new Date().toLocaleDateString()}
    `;
    
    const blob = new Blob([certificateContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AMC_Certificate_${selectedPlan.name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#28a745';
      case 'in_progress': return '#ffc107';
      case 'scheduled': return '#17a2b8';
      case 'registered': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed': return 'Completed';
      case 'in_progress': return 'In Progress';
      case 'scheduled': return 'Scheduled';
      case 'registered': return 'Registered';
      default: return status;
    }
  };

  return (
    <div style={styles.container}>
      <button onClick={() => onNavigate('dashboard')} style={styles.backBtn}>
        ← Back to Dashboard
      </button>
      <div style={styles.header}>
        <h1 style={styles.title}>AMC Plans Management</h1>
        <p style={styles.subtitle}>Manage your maintenance contracts efficiently</p>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.controlsSection}>
        <div style={styles.searchBar}>
          <input
            type="text"
            placeholder="🔍 Search by product name, model, or category..."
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
            <option value="expiring">Expiring Soon</option>
          </select>
          <button style={styles.enrollButton} onClick={handleViewServiceTracking}>
            📊 Service Tracking
          </button>
          <button style={styles.enrollButton} onClick={handleEnroll}>
            + Enroll New Product
          </button>
        </div>
      </div>

      {loading ? (
        <div style={styles.loadingContainer}>
          <p>Loading your AMC plans...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div style={styles.emptyState}>
          <p style={styles.emptyText}>No AMC plans found. Start by enrolling a new product!</p>
          <button style={styles.enrollButton} onClick={handleEnroll}>
            + Enroll First Product
          </button>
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
                  <p style={styles.planModel}>{plan.model} • {plan.category}</p>
                </div>
                <span style={{
                  ...styles.statusBadge,
                  backgroundColor: plan.status === 'Active' ? '#27ae60' :
                                  plan.status === 'Pending Approval' ? '#f39c12' : '#e74c3c'
                }}>
                  {plan.status}
                </span>
              </div>

              <div style={styles.planDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Serial Number:</span>
                  <span style={styles.value}>{plan.serial_no}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Purchase Date:</span>
                  <span style={styles.value}>{plan.purchaseDate}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Expiry Date:</span>
                  <span style={{...styles.value, color: plan.expiring ? '#e74c3c' : '#333'}}
                  >
                    {plan.expiryDate} {plan.expiring && '(Expiring Soon)'}
                  </span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.label}>Coverage:</span>
                  <span style={styles.value}>{plan.coverage}</span>
                </div>
              </div>

              <div style={styles.progressSection}>
                <div style={styles.progressLabel}>
                  <span>Service Visits Used</span>
                  <span style={styles.progressValue}>{plan.visits}</span>
                </div>
                <div style={styles.progressBar}>
                  <div
                    style={{
                      ...styles.progressFill,
                      width: `${(plan.used_visits / plan.total_visits) * 100}%`
                    }}
                  />
                </div>
              </div>

              <div style={styles.benefitsSection}>
                <h4 style={styles.benefitsTitle}>Benefits</h4>
                <ul style={styles.benefitsList}>
                  <li>✓ 24/7 Customer Support</li>
                  <li>✓ Free Service Visits: {plan.total_visits}</li>
                  <li>✓ Genuine Spare Parts</li>
                  <li>✓ Preventive Maintenance</li>
                </ul>
              </div>

              <div style={styles.savingsBox}>
                <span style={styles.savingsLabel}>Total Savings</span>
                <span style={styles.savingsValue}>{plan.savings}</span>
              </div>

              <div style={styles.actionButtonsSection}>
                <button
                  style={styles.actionButton}
                  onClick={() => handleShowDetails(plan)}
                >
                  View Details
                </button>
                <button
                  style={styles.serviceButton}
                  onClick={() => handleServiceRequest(plan)}
                >
                  Request Service
                </button>
                <button
                  style={styles.renewButton}
                  onClick={() => handleRenew(plan)}
                >
                  Renew Plan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Service Request Modal */}
      {showServiceForm && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Request Service - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <form onSubmit={handleServiceSubmit} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Issue Type *</label>
                <select name="issueType" required style={styles.formInput}>
                  <option value="">Select Issue Type</option>
                  <option value="Maintenance">Routine Maintenance</option>
                  <option value="Repair">Product Repair</option>
                  <option value="Inspection">Inspection</option>
                  <option value="Replacement">Part Replacement</option>
                </select>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Issue Description *</label>
                <textarea
                  name="issueDescription"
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
                  required
                  style={styles.formInput}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="emergency"
                    defaultChecked={false}
                  />
                  Emergency Service (Additional charges may apply)
                </label>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" style={styles.submitButton}>
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renewal Modal */}
      {showRenewForm && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Renew Plan - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>
            <div style={styles.renewContent}>
              <div style={styles.renewInfo}>
                <p><strong>Current Product:</strong> {selectedPlan.name}</p>
                <p><strong>Current Expiry:</strong> {selectedPlan.expiryDate}</p>
                <p style={{fontSize: '14px', color: '#7f8c8d', marginBottom: '20px'}}>
                  Select a renewal plan type below. Your request will be sent to admin for approval.
                </p>
              </div>

              <div style={styles.planTypesGrid}>
                {/* Basic Plan */}
                <div 
                  style={{
                    ...styles.planTypeCard,
                    border: selectedRenewalType === 'basic' ? '2px solid #3498db' : '1px solid #ecf0f1',
                    backgroundColor: selectedRenewalType === 'basic' ? '#ecf7ff' : '#f8f9fa',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedRenewalType('basic')}
                >
                  <h3 style={styles.planTypeTitle}>Basic</h3>
                  <div style={styles.planTypePrice}>₹1,499</div>
                  <ul style={styles.planTypeFeatures}>
                    <li>✓ 1 Year Coverage</li>
                    <li>✓ 2 Free Service Visits</li>
                    <li>✓ Email Support</li>
                    <li>✓ Basic Maintenance</li>
                  </ul>
                  <button
                    type="button"
                    style={{
                      ...styles.selectPlanBtn,
                      backgroundColor: selectedRenewalType === 'basic' ? '#3498db' : '#ecf0f1',
                      color: selectedRenewalType === 'basic' ? 'white' : '#2c3e50'
                    }}
                  >
                    {selectedRenewalType === 'basic' ? '✓ Selected' : 'Select Basic'}
                  </button>
                </div>

                {/* Medium Plan */}
                <div 
                  style={{
                    ...styles.planTypeCard,
                    border: selectedRenewalType === 'medium' ? '2px solid #f39c12' : '2px solid #ecf0f1',
                    position: 'relative',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedRenewalType('medium')}
                >
                  <div style={styles.popularBadge}>Most Popular</div>
                  <h3 style={styles.planTypeTitle}>Medium</h3>
                  <div style={styles.planTypePrice}>₹2,499</div>
                  <ul style={styles.planTypeFeatures}>
                    <li>✓ 1 Year Coverage</li>
                    <li>✓ 4 Free Service Visits</li>
                    <li>✓ Phone Support</li>
                    <li>✓ Priority Service</li>
                    <li>✓ Parts Warranty</li>
                  </ul>
                  <button
                    type="button"
                    style={{
                      ...styles.selectPlanBtn,
                      backgroundColor: selectedRenewalType === 'medium' ? '#f39c12' : '#ecf0f1',
                      color: selectedRenewalType === 'medium' ? 'white' : '#2c3e50',
                      border: `1px solid ${selectedRenewalType === 'medium' ? '#f39c12' : '#bdc3c7'}`
                    }}
                  >
                    {selectedRenewalType === 'medium' ? '✓ Selected' : 'Select Medium'}
                  </button>
                </div>

                {/* Premium Plan */}
                <div 
                  style={{
                    ...styles.planTypeCard,
                    border: selectedRenewalType === 'premium' ? '2px solid #27ae60' : '1px solid #ecf0f1',
                    backgroundColor: selectedRenewalType === 'premium' ? '#e8f8f5' : '#f8f9fa',
                    cursor: 'pointer'
                  }}
                  onClick={() => setSelectedRenewalType('premium')}
                >
                  <h3 style={styles.planTypeTitle}>Premium</h3>
                  <div style={styles.planTypePrice}>₹3,999</div>
                  <ul style={styles.planTypeFeatures}>
                    <li>✓ 1 Year Coverage</li>
                    <li>✓ 6 Free Service Visits</li>
                    <li>✓ 24/7 Phone Support</li>
                    <li>✓ Express Service</li>
                    <li>✓ Extended Parts Warranty</li>
                    <li>✓ Free Replacement Option</li>
                  </ul>
                  <button
                    type="button"
                    style={{
                      ...styles.selectPlanBtn,
                      backgroundColor: selectedRenewalType === 'premium' ? '#27ae60' : '#ecf0f1',
                      color: selectedRenewalType === 'premium' ? 'white' : '#2c3e50'
                    }}
                  >
                    {selectedRenewalType === 'premium' ? '✓ Selected' : 'Select Premium'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleRenewSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                  <label style={styles.checkbox}>
                    <input type="checkbox" required />
                    I agree to renew the AMC plan with the {selectedRenewalType.charAt(0).toUpperCase() + selectedRenewalType.slice(1)} type
                  </label>
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.checkbox}>
                    <input type="checkbox" required />
                    I accept the terms and conditions
                  </label>
                </div>

                <div style={{backgroundColor: '#e8f5e9', padding: '15px', borderRadius: '6px', marginBottom: '20px', fontSize: '13px', color: '#2e7d32'}}>
                  <strong>Note:</strong> Your renewal request will be sent to the admin for approval. You'll receive an email notification once it's approved.
                </div>

                <div style={styles.modalFooter}>
                  <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                    Cancel
                  </button>
                  <button type="submit" style={styles.submitButton}>
                    Request Renewal ({selectedRenewalType})
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showDetails && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={{...styles.modal, maxHeight: '80vh', overflowY: 'auto'}} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Plan Details - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            <div style={styles.detailsContent}>
              <div style={styles.detailsSection}>
                <h3>Product Information</h3>
                <div style={styles.detailGrid}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Product Name</span>
                    <span style={styles.detailValue}>{selectedPlan.name}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Model</span>
                    <span style={styles.detailValue}>{selectedPlan.model}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Category</span>
                    <span style={styles.detailValue}>{selectedPlan.category}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Serial Number</span>
                    <span style={styles.detailValue}>{selectedPlan.serial_no}</span>
                  </div>
                </div>
              </div>

              <div style={styles.detailsSection}>
                <h3>Coverage Period</h3>
                <div style={styles.detailGrid}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Purchase Date</span>
                    <span style={styles.detailValue}>{selectedPlan.purchaseDate}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Expiry Date</span>
                    <span style={styles.detailValue}>{selectedPlan.expiryDate}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Coverage Type</span>
                    <span style={styles.detailValue}>{selectedPlan.coverage}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Status</span>
                    <span style={{...styles.detailValue, color: selectedPlan.status === 'Active' ? '#27ae60' : '#f39c12'}}>
                      {selectedPlan.status}
                    </span>
                  </div>
                </div>
              </div>

              <div style={styles.detailsSection}>
                <h3>Service Summary</h3>
                <div style={styles.detailGrid}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Total Visits</span>
                    <span style={styles.detailValue}>{selectedPlan.total_visits}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Visits Used</span>
                    <span style={styles.detailValue}>{selectedPlan.used_visits}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Remaining Visits</span>
                    <span style={styles.detailValue}>{selectedPlan.total_visits - selectedPlan.used_visits}</span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Total Savings</span>
                    <span style={styles.detailValue}>{selectedPlan.savings}</span>
                  </div>
                </div>
              </div>

              <div style={styles.detailsSection}>
                <h3>Included Benefits</h3>
                <ul style={styles.benefitsList}>
                  <li>✓ 24/7 Customer Support Hotline</li>
                  <li>✓ Free Annual Maintenance</li>
                  <li>✓ Priority Service Response within 24 hours</li>
                  <li>✓ Genuine Spare Parts Warranty</li>
                  <li>✓ Preventive Maintenance Checklist</li>
                  <li>✓ Free Extended Warranty Option</li>
                </ul>
              </div>

              <div style={styles.modalFooter}>
                <button style={styles.cancelButton} onClick={handleCloseModal}>
                  Close
                </button>
                <button style={styles.downloadButton} onClick={handleDownloadCertificate}>
                  📥 Download Certificate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enroll New Product Modal */}
      {showEnrollForm && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={{...styles.modal, maxHeight: '80vh', overflowY: 'auto'}} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Enroll New Product</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            <form onSubmit={handleEnrollSubmit} style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Product Name *</label>
                <input
                  type="text"
                  name="productName"
                  required
                  style={styles.formInput}
                  placeholder="e.g., Samsung AC, LG Refrigerator"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Product Category *</label>
                <select name="productCategory" required style={styles.formInput}>
                  <option value="">Select Category</option>
                  <option value="Cooling">Cooling Appliances</option>
                  <option value="Heating">Heating Appliances</option>
                  <option value="Kitchen">Kitchen Appliances</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Brand/Model *</label>
                <input
                  type="text"
                  name="productBrand"
                  required
                  style={styles.formInput}
                  placeholder="e.g., Model No. XYZ123"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Product Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={styles.formInput}
                  onChange={handleProductImageUpload}
                />
                {productImagePreview && (
                  <div style={styles.imagePreview}>
                    <img src={productImagePreview} alt="Product" style={{maxWidth: '100%', maxHeight: '150px'}} />
                  </div>
                )}
              </div>

              <div style={styles.formGroup}>
                <label style={styles.checkbox}>
                  <input type="checkbox" required />
                  I accept the AMC terms and conditions
                </label>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" style={styles.cancelButton} onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" style={styles.submitButton}>
                  Enroll Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service Tracking Modal */}
      {showServiceTracking && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={{...styles.modal, maxHeight: '80vh', overflowY: 'auto', maxWidth: '800px'}} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Service Request Tracking</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            <div style={styles.timelineContainer}>
              {amcPlans.length > 0 ? (
                amcPlans.map((plan) => (
                  plan.serviceRequests && plan.serviceRequests.length > 0 && (
                    <div key={plan.id} style={styles.planServiceSection}>
                      <h3 style={styles.planServiceTitle}>{plan.name}</h3>
                      {plan.serviceRequests.map((service, index) => (
                        <div key={index} style={styles.serviceRequestItem}>
                          <div style={{...styles.statusDot, backgroundColor: getStatusColor(service.status)}} />
                          <div style={styles.serviceRequestContent}>
                            <div style={styles.serviceRequestHeader}>
                              <h4 style={styles.serviceTitle}>{getStatusText(service.status)}</h4>
                              <span style={{...styles.statusBadge, backgroundColor: getStatusColor(service.status), color: 'white'}}>
                                {getStatusText(service.status)}
                              </span>
                            </div>
                            <p style={styles.serviceDescription}>{service.issue_description}</p>
                            <div style={styles.serviceDetails}>
                              <span>📅 {new Date(service.created_at || new Date()).toLocaleDateString()}</span>
                              {service.assigned_to && <span>👨‍🔧 Assigned to: {service.assigned_to}</span>}
                              {service.notes && <span>📝 {service.notes}</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ))
              ) : (
                <p style={styles.emptyText}>No service requests found. Raise a service request to get started!</p>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button style={styles.cancelButton} onClick={handleCloseModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Plan Service History Modal */}
      {showServiceTracking && selectedPlan && (
        <div style={styles.modalOverlay} onClick={handleCloseModal}>
          <div style={{...styles.modal, maxHeight: '80vh', overflowY: 'auto'}} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2>Service History - {selectedPlan.name}</h2>
              <button style={styles.closeButton} onClick={handleCloseModal}>✕</button>
            </div>

            <div style={styles.timelineContainer}>
              {selectedPlan.serviceRequests && selectedPlan.serviceRequests.length > 0 ? (
                selectedPlan.serviceRequests.map((service, index) => (
                  <div key={index} style={styles.timelineItem}>
                    <div style={{...styles.timelineDot, backgroundColor: getStatusColor(service.status)}} />
                    <div style={styles.timelineContent}>
                      <h4 style={styles.timelineTitle}>{getStatusText(service.status)}</h4>
                      <p style={styles.timelineDescription}>{service.issue_description}</p>
                      <p style={styles.timelineDate}>
                        {new Date(service.created_at || new Date()).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p style={styles.emptyText}>No service requests yet. Request a service to get started!</p>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button style={styles.cancelButton} onClick={handleCloseModal}>
                Close
              </button>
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
  enrollButton: {
    padding: '10px 25px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
    transition: 'all 0.3s ease'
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
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.3s ease',
    border: '1px solid #ecf0f1',
    display: 'flex',
    flexDirection: 'column'
  },
  planCardHover: {
    transform: 'translateY(-5px)',
    boxShadow: '0 8px 16px rgba(0, 0, 0, 0.15)'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '15px',
    paddingBottom: '15px',
    borderBottom: '1px solid #ecf0f1'
  },
  planName: {
    margin: '0 0 5px 0',
    fontSize: '18px',
    fontWeight: '700',
    color: '#2c3e50'
  },
  planModel: {
    margin: 0,
    fontSize: '13px',
    color: '#95a5a6'
  },
  statusBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    color: 'white',
    whiteSpace: 'nowrap'
  },
  planDetails: {
    fontSize: '13px',
    marginBottom: '15px',
    flex: 1
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
    paddingBottom: '8px'
  },
  label: {
    color: '#7f8c8d',
    fontWeight: '600'
  },
  value: {
    color: '#2c3e50',
    fontWeight: '500'
  },
  progressSection: {
    marginBottom: '15px'
  },
  progressLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#2c3e50'
  },
  progressValue: {
    color: '#3498db'
  },
  progressBar: {
    backgroundColor: '#ecf0f1',
    height: '8px',
    borderRadius: '4px',
    overflow: 'hidden'
  },
  progressFill: {
    backgroundColor: '#3498db',
    height: '100%',
    transition: 'width 0.3s ease'
  },
  benefitsSection: {
    backgroundColor: '#f8f9fa',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '12px'
  },
  benefitsTitle: {
    margin: '0 0 8px 0',
    fontSize: '13px',
    fontWeight: '700',
    color: '#2c3e50'
  },
  benefitsList: {
    margin: 0,
    padding: '0 0 0 20px',
    fontSize: '12px',
    color: '#555'
  },
  savingsBox: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    backgroundColor: '#ecf7ff',
    borderRadius: '8px',
    marginBottom: '15px',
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
    backgroundColor: '#f39c12',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '12px',
    transition: 'all 0.3s ease'
  },
  renewButton: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#e74c3c',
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
    color: '#95a5a6',
    padding: 0
  },
  form: {
    padding: '25px'
  },
  formGroup: {
    marginBottom: '20px'
  },
  formInput: {
    width: '100%',
    padding: '10px 15px',
    border: '1px solid #ecf0f1',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    outline: 'none',
    marginTop: '8px'
  },
  formTextarea: {
    width: '100%',
    padding: '10px 15px',
    border: '1px solid #ecf0f1',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    outline: 'none',
    marginTop: '8px',
    resize: 'vertical'
  },
  checkbox: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '14px',
    cursor: 'pointer',
    color: '#2c3e50'
  },
  modalFooter: {
    display: 'flex',
    gap: '10px',
    padding: '25px',
    borderTop: '1px solid #ecf0f1',
    justifyContent: 'flex-end'
  },
  cancelButton: {
    padding: '10px 25px',
    backgroundColor: '#ecf0f1',
    color: '#2c3e50',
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
    fontSize: '14px'
  },
  downloadButton: {
    padding: '10px 25px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px'
  },
  detailsContent: {
    padding: '25px'
  },
  detailsSection: {
    marginBottom: '30px'
  },
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginTop: '15px'
  },
  detailItem: {
    padding: '15px',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    borderLeft: '3px solid #3498db'
  },
  detailLabel: {
    display: 'block',
    fontSize: '12px',
    color: '#95a5a6',
    marginBottom: '5px'
  },
  detailValue: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#2c3e50'
  },
  imagePreview: {
    marginTop: '10px',
    padding: '10px',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    textAlign: 'center'
  },
  renewContent: {
    padding: '25px'
  },
  renewInfo: {
    backgroundColor: '#f8f9fa',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px'
  },
  renewPrice: {
    color: '#27ae60',
    fontSize: '16px',
    fontWeight: '700'
  },
  planTypesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '15px',
    marginBottom: '25px'
  },
  planTypeCard: {
    backgroundColor: '#f8f9fa',
    border: '1px solid #ecf0f1',
    borderRadius: '8px',
    padding: '20px',
    textAlign: 'center',
    transition: 'all 0.3s ease',
    cursor: 'pointer'
  },
  planTypeTitle: {
    margin: '0 0 10px 0',
    fontSize: '18px',
    fontWeight: '700',
    color: '#2c3e50'
  },
  planTypePrice: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#27ae60',
    margin: '10px 0'
  },
  planTypeFeatures: {
    margin: '15px 0',
    padding: '0 0 0 15px',
    fontSize: '12px',
    color: '#555',
    textAlign: 'left'
  },
  selectPlanBtn: {
    width: '100%',
    padding: '10px 15px',
    marginTop: '15px',
    backgroundColor: '#ecf0f1',
    color: '#2c3e50',
    border: '1px solid #bdc3c7',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
    transition: 'all 0.3s ease'
  },
  selectPlanBtnActive: {
    backgroundColor: '#f39c12',
    color: 'white',
    border: '1px solid #f39c12'
  },
  popularBadge: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    backgroundColor: '#f39c12',
    color: 'white',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '700'
  },
  timelineContainer: {
    padding: '25px'
  },
  timelineItem: {
    display: 'flex',
    marginBottom: '20px',
    paddingLeft: '30px',
    position: 'relative'
  },
  timelineDot: {
    position: 'absolute',
    left: '0',
    top: '3px',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    border: '2px solid white'
  },
  timelineContent: {
    flex: 1
  },
  timelineTitle: {
    margin: '0 0 5px 0',
    fontSize: '14px',
    fontWeight: '700',
    color: '#2c3e50'
  },
  timelineDescription: {
    margin: '0 0 5px 0',
    fontSize: '13px',
    color: '#7f8c8d'
  },
  timelineDate: {
    margin: 0,
    fontSize: '12px',
    color: '#95a5a6'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px'
  },
  emptyText: {
    fontSize: '16px',
    color: '#95a5a6',
    marginBottom: '20px'
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '40px 20px',
    color: '#7f8c8d'
  },
  planServiceSection: {
    marginBottom: '25px',
    padding: '15px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    borderLeft: '4px solid #3498db'
  },
  planServiceTitle: {
    margin: '0 0 15px 0',
    fontSize: '16px',
    fontWeight: '700',
    color: '#2c3e50'
  },
  serviceRequestItem: {
    display: 'flex',
    padding: '15px',
    backgroundColor: 'white',
    borderRadius: '6px',
    marginBottom: '10px',
    borderLeft: '3px solid #ecf0f1'
  },
  statusDot: {
    minWidth: '16px',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    marginTop: '3px',
    marginRight: '15px',
    flexShrink: 0
  },
  serviceRequestContent: {
    flex: 1
  },
  serviceRequestHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px'
  },
  serviceTitle: {
    margin: 0,
    fontSize: '14px',
    fontWeight: '600',
    color: '#2c3e50'
  },
  serviceDescription: {
    margin: '5px 0',
    fontSize: '13px',
    color: '#7f8c8d'
  },
  serviceDetails: {
    display: 'flex',
    gap: '15px',
    fontSize: '12px',
    color: '#95a5a6',
    marginTop: '8px'
  }
};

export default AMCPlans;

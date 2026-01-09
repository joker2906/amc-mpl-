import React, { useState, useEffect } from 'react';
import api from '../services/api';

function AdminApprovals({ onNavigate }) {
  const [pendingAMC, setPendingAMC] = useState([]);
  const [pendingMPL, setPendingMPL] = useState([]);
  const [pendingRenewals, setPendingRenewals] = useState([]);
  const [pendingMPLServices, setPendingMPLServices] = useState([]);
  const [pendingAMCServices, setPendingAMCServices] = useState([]);
  const [approvedAMC, setApprovedAMC] = useState([]);
  const [approvedMPL, setApprovedMPL] = useState([]);
  const [rejectedAMC, setRejectedAMC] = useState([]);
  const [rejectedMPL, setRejectedMPL] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('amc');
  const [activeStatus, setActiveStatus] = useState('pending');
  const [approvingId, setApprovingId] = useState(null);
  const [approvalNotes, setApprovalNotes] = useState({});
  const [completionData, setCompletionData] = useState({});
  const [showCompletionModal, setShowCompletionModal] = useState(null);
  const [technicianAssignData, setTechnicianAssignData] = useState({});
  const [showAssignModal, setShowAssignModal] = useState(null);

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const fetchPendingApprovals = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      console.log('Fetching pending approvals...');
      console.log('API Base URL:', process.env.REACT_APP_API_URL || 'http://localhost:8000/api');
      
      const [amcPending, mplPending, renewalData, amcServiceData, mplServiceData, amcApproved, mplApproved, amcRejected, mplRejected] = await Promise.all([
        api.getPendingAMCPlans().catch((err) => {
          console.log('getPendingAMCPlans error:', err);
          return [];
        }),
        api.getPendingMPLPlans().catch((err) => {
          console.log('getPendingMPLPlans error:', err);
          return [];
        }),
        api.getPendingRenewalRequests().catch((err) => {
          console.log('getPendingRenewalRequests error:', err);
          return [];
        }),
        api.getPendingAMCServiceRequests().catch((err) => {
          console.log('getPendingAMCServiceRequests error:', err);
          return [];
        }),
        api.getPendingMPLServiceRequests().catch((err) => {
          console.log('getPendingMPLServiceRequests error:', err);
          return [];
        }),
        api.getApprovedAMCPlans().catch((err) => {
          console.log('getApprovedAMCPlans error:', err);
          return [];
        }),
        api.getApprovedMPLPlans().catch((err) => {
          console.log('getApprovedMPLPlans error:', err);
          return [];
        }),
        api.getRejectedAMCPlans().catch((err) => {
          console.log('getRejectedAMCPlans error:', err);
          return [];
        }),
        api.getRejectedMPLPlans().catch((err) => {
          console.log('getRejectedMPLPlans error:', err);
          return [];
        })
      ]);
      
      console.log('Data loaded:', {
        pendingAMC: amcPending.length,
        pendingMPL: mplPending.length,
        pendingRenewals: renewalData.length,
        pendingAMCServices: amcServiceData.length,
        pendingMPLServices: mplServiceData.length,
        approvedAMC: amcApproved.length,
        approvedMPL: mplApproved.length
      });
      
      setPendingAMC(amcPending);
      setPendingMPL(mplPending);
      setPendingRenewals(renewalData);
      setPendingAMCServices(amcServiceData);
      setPendingMPLServices(mplServiceData);
      setApprovedAMC(amcApproved);
      setApprovedMPL(mplApproved);
      setRejectedAMC(amcRejected);
      setRejectedMPL(mplRejected);
      setLoading(false);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(`Failed to load data: ${err.message}`);
      setLoading(false);
    }
  };

  const handleApprove = async (plan, planType) => {
    if (approvingId) return;
    setApprovingId(plan.id);
    setError('');
    setSuccess('');
    try {
      await api.approvePlan(planType, plan.id, {
        approval_status: 'approved',
        approval_notes: approvalNotes[plan.id] || ''
      });
      setSuccess(`${planType.toUpperCase()} plan approved!`);
      setApprovalNotes(prev => {
        const newNotes = { ...prev };
        delete newNotes[plan.id];
        return newNotes;
      });
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Approval error:', err);
      setError(`Failed to approve plan: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleApproveRenewal = async (renewal) => {
    if (approvingId) return;
    setApprovingId(renewal.id);
    setError('');
    setSuccess('');
    try {
      await api.approveRenewalRequest(renewal.id, {
        approval_notes: approvalNotes[renewal.id] || ''
      });
      setSuccess('Renewal request approved!');
      setApprovalNotes(prev => {
        const newNotes = { ...prev };
        delete newNotes[renewal.id];
        return newNotes;
      });
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Renewal approval error:', err);
      setError(`Failed to approve renewal: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleApproveServiceRequest = async (serviceRequest) => {
    if (approvingId) return;
    
    setApprovingId(serviceRequest.id);
    setError('');
    setSuccess('');
    try {
      // Check if it's an MPL or AMC service request
      if (serviceRequest.mpl_plan_id) {
        // MPL service request
        await api.approveMPLServiceRequest(serviceRequest.id, {
          status: 'approved',
          approval_notes: approvalNotes[serviceRequest.id] || ''
        });
      } else {
        // AMC service request - use admin endpoint
        await api.approveAMCServiceRequest(serviceRequest.id, {
          approval_notes: approvalNotes[serviceRequest.id] || ''
        });
      }
      
      setSuccess('Service request approved!');
      
      setApprovalNotes(prev => {
        const newNotes = { ...prev };
        delete newNotes[serviceRequest.id];
        return newNotes;
      });
      
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Service approval error:', err);
      setError(`Failed to approve service request: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleRejectServiceRequest = async (serviceRequest) => {
    if (approvingId) return;
    
    setApprovingId(serviceRequest.id);
    setError('');
    setSuccess('');
    try {
      // Check if it's an MPL or AMC service request
      if (serviceRequest.mpl_plan_id) {
        // MPL service request
        await api.rejectMPLServiceRequest(serviceRequest.id, {
          rejection_notes: approvalNotes[serviceRequest.id] || ''
        });
      } else {
        // AMC service request - use admin endpoint
        await api.rejectAMCServiceRequest(serviceRequest.id, {
          rejection_notes: approvalNotes[serviceRequest.id] || ''
        });
      }
      
      setSuccess('Service request rejected!');
      
      setApprovalNotes(prev => {
        const newNotes = { ...prev };
        delete newNotes[serviceRequest.id];
        return newNotes;
      });
      
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Service rejection error:', err);
      setError(`Failed to reject service request: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleAssignTechnician = async (serviceRequest) => {
    if (approvingId) return;
    
    const data = technicianAssignData[serviceRequest.id];
    if (!data || !data.technician_name || !data.technician_phone) {
      setError('Please fill in technician details');
      return;
    }

    setApprovingId(serviceRequest.id);
    setError('');
    setSuccess('');
    try {
      // Check if it's an MPL or AMC service request
      if (serviceRequest.mpl_plan_id) {
        // MPL service request
        await api.assignTechnicianToMPLService(serviceRequest.id, {
          technician_name: data.technician_name,
          technician_phone: data.technician_phone,
          notes: data.notes || ''
        });
      } else {
        // AMC service request
        await api.assignTechnicianToService(serviceRequest.amc_plan_id, serviceRequest.id, {
          technician_name: data.technician_name,
          technician_phone: data.technician_phone,
          notes: data.notes || ''
        });
      }
      
      setSuccess('Technician assigned successfully!');
      
      setTechnicianAssignData(prev => {
        const newData = { ...prev };
        delete newData[serviceRequest.id];
        return newData;
      });
      
      setShowAssignModal(null);
      
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Technician assignment error:', err);
      setError(`Failed to assign technician: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleCompleteAMCServiceRequest = async (serviceRequest) => {
    if (approvingId) return;
    
    const data = completionData[serviceRequest.id] || {};

    setApprovingId(serviceRequest.id);
    setError('');
    setSuccess('');
    try {
      // Check if it's an MPL or AMC service request
      if (serviceRequest.mpl_plan_id) {
        // MPL service request
        await api.completeMPLServiceRequest(serviceRequest.id, {
          notes: data.notes || ''
        });
      } else {
        // AMC service request
        await api.completeServiceRequest(serviceRequest.amc_plan_id, serviceRequest.id, {
          notes: data.notes || ''
        });
      }
      
      setSuccess('Service request completed successfully!');
      
      setCompletionData(prev => {
        const newData = { ...prev };
        delete newData[serviceRequest.id];
        return newData;
      });
      
      setShowCompletionModal(null);
      
      setTimeout(() => {
        fetchPendingApprovals();
      }, 1000);
    } catch (err) {
      console.error('Service completion error:', err);
      setError(`Failed to complete service request: ${err.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const renderPlanCard = (plan, planType, readOnly = false) => (
    <div key={plan.id} style={styles.planCard}>
      <div style={styles.planHeader}>
        <h3 style={styles.planName}>{plan.name}</h3>
        <span style={{...styles.badge, backgroundColor: 
          plan.approval_status === 'approved' ? '#27ae60' :
          plan.approval_status === 'rejected' ? '#e74c3c' : '#f39c12'
        }}>{plan.approval_status.toUpperCase()}</span>
      </div>

      <div style={styles.planDetails}>
        {planType === 'amc' ? (
          <>
            <p><strong>Category:</strong> {plan.category}</p>
            <p><strong>Model:</strong> {plan.model}</p>
            <p><strong>Serial:</strong> {plan.serial_no}</p>
            <p><strong>Coverage:</strong> {plan.coverage}</p>
            <p><strong>Visits:</strong> {plan.used_visits}/{plan.total_visits}</p>
          </>
        ) : (
          <>
            <p><strong>Product:</strong> {plan.product_type}</p>
            <p><strong>Coverage:</strong> {plan.coverage_type}</p>
            <p><strong>Premium:</strong> ₹{plan.premium}</p>
            {plan.description && <p><strong>Description:</strong> {plan.description}</p>}
          </>
        )}
        <p style={styles.userInfo}><strong>Submitted by:</strong> User ID {plan.user_id}</p>
      </div>

      {!readOnly && (
        <div style={styles.approvalSection}>
          <textarea
            placeholder="Add approval notes (optional)"
            value={approvalNotes[plan.id] || ''}
            onChange={(e) => setApprovalNotes(prev => ({
              ...prev,
              [plan.id]: e.target.value
            }))}
            style={styles.notesTextarea}
          />
          <div style={styles.buttonGroup}>
            <button
              onClick={() => handleApprove(plan, planType)}
              style={{...styles.approveBtn, opacity: approvingId === plan.id ? 0.7 : 1}}
              disabled={approvingId === plan.id}
            >
              {approvingId === plan.id ? 'Approving...' : '✓ Approve'}
            </button>
            <button
              onClick={() => handleApprove(plan, planType)}
              style={{...styles.rejectBtn, opacity: approvingId === plan.id ? 0.7 : 1}}
              disabled={approvingId === plan.id}
            >
              {approvingId === plan.id ? 'Rejecting...' : '✗ Reject'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderRenewalCard = (renewal) => (
    <div key={renewal.id} style={styles.planCard}>
      <div style={styles.planHeader}>
        <h3 style={styles.planName}>Renewal Request #{renewal.id}</h3>
        <span style={{...styles.badge, backgroundColor: '#f39c12'}}>
          {(renewal.status || 'pending').toUpperCase()}
        </span>
      </div>

      <div style={styles.planDetails}>
        <p><strong>AMC Plan ID:</strong> {renewal.amc_plan_id}</p>
        <p><strong>Renewal Type:</strong> {renewal.renewal_type}</p>
        <p><strong>Requested Date:</strong> {new Date(renewal.created_at || new Date()).toLocaleDateString()}</p>
      </div>

      <div style={styles.approvalSection}>
        <textarea
          placeholder="Add approval notes (optional)"
          value={approvalNotes[renewal.id] || ''}
          onChange={(e) => setApprovalNotes(prev => ({
            ...prev,
            [renewal.id]: e.target.value
          }))}
          style={styles.notesTextarea}
        />
        <div style={styles.buttonGroup}>
          <button
            onClick={() => handleApproveRenewal(renewal)}
            style={{...styles.approveBtn, opacity: approvingId === renewal.id ? 0.7 : 1}}
            disabled={approvingId === renewal.id}
          >
            {approvingId === renewal.id ? 'Approving...' : '✓ Approve'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderAMCServiceCard = (serviceRequest) => (
    <div key={serviceRequest.id} style={styles.planCard}>
      <div style={styles.planHeader}>
        <h3 style={styles.planName}>Service Request #{serviceRequest.id}</h3>
        <span style={{...styles.badge, backgroundColor: 
          serviceRequest.status === 'approved' ? '#27ae60' :
          serviceRequest.status === 'assigned' ? '#3498db' :
          serviceRequest.status === 'completed' ? '#27ae60' :
          serviceRequest.status === 'rejected' ? '#e74c3c' : '#f39c12'
        }}>
          {(serviceRequest.status || 'pending').toUpperCase()}
        </span>
      </div>

      <div style={styles.planDetails}>
        <p><strong>Product:</strong> {serviceRequest.plan_name}</p>
        <p><strong>Plan ID:</strong> {serviceRequest.amc_plan_id}</p>
        <p><strong>Issue Type:</strong> {serviceRequest.issue_type || 'General'}</p>
        <p><strong>Description:</strong> {serviceRequest.issue_description}</p>
        {serviceRequest.preferred_date && (
          <p><strong>Preferred Date:</strong> {new Date(serviceRequest.preferred_date).toLocaleDateString()}</p>
        )}
        {serviceRequest.assigned_to && (
          <p><strong>Assigned To:</strong> <strong style={{color: '#27ae60'}}>{serviceRequest.assigned_to}</strong></p>
        )}
        <p><strong>Requested On:</strong> {new Date(serviceRequest.created_at || new Date()).toLocaleDateString()}</p>
      </div>

      <div style={styles.approvalSection}>
        {serviceRequest.status !== 'approved' && serviceRequest.status !== 'rejected' && (
          <>
            <textarea
              placeholder="Add notes (optional)"
              value={approvalNotes[serviceRequest.id] || ''}
              onChange={(e) => setApprovalNotes(prev => ({
                ...prev,
                [serviceRequest.id]: e.target.value
              }))}
              style={styles.notesTextarea}
            />
            <div style={styles.buttonGroup}>
              <button
                onClick={() => handleApproveServiceRequest(serviceRequest)}
                style={{...styles.approveBtn, opacity: approvingId === serviceRequest.id ? 0.7 : 1}}
                disabled={approvingId === serviceRequest.id}
              >
                {approvingId === serviceRequest.id ? 'Processing...' : '✓ Approve'}
              </button>
              <button
                onClick={() => handleRejectServiceRequest(serviceRequest)}
                style={{...styles.rejectBtn, opacity: approvingId === serviceRequest.id ? 0.7 : 1}}
                disabled={approvingId === serviceRequest.id}
              >
                {approvingId === serviceRequest.id ? 'Processing...' : '✗ Reject'}
              </button>
            </div>
          </>
        )}
        
        {serviceRequest.status === 'approved' && !serviceRequest.assigned_to && (
          <button
            onClick={() => setShowAssignModal(serviceRequest)}
            style={{
              ...styles.approveBtn,
              width: '100%',
              backgroundColor: '#3498db',
              opacity: approvingId === serviceRequest.id ? 0.7 : 1
            }}
            disabled={approvingId === serviceRequest.id}
          >
            {approvingId === serviceRequest.id ? 'Processing...' : '👨‍🔧 Assign Technician'}
          </button>
        )}
        
        {(serviceRequest.status === 'assigned' || serviceRequest.assigned_to) && (
          <button
            onClick={() => setShowCompletionModal(serviceRequest)}
            style={{
              ...styles.approveBtn,
              width: '100%',
              backgroundColor: '#27ae60',
              opacity: approvingId === serviceRequest.id ? 0.7 : 1
            }}
            disabled={approvingId === serviceRequest.id}
          >
            {approvingId === serviceRequest.id ? 'Processing...' : '✓ Mark Complete'}
          </button>
        )}
      </div>
    </div>
  );

  const renderServiceRequestCard = (service) => (
    <div key={service.id} style={styles.planCard}>
      <div style={styles.planHeader}>
        <h3 style={styles.planName}>Service Request #{service.id}</h3>
        <span style={{...styles.badge, backgroundColor: 
          service.status === 'approved' ? '#27ae60' :
          service.status === 'assigned' ? '#3498db' :
          service.status === 'completed' ? '#27ae60' :
          service.status === 'rejected' ? '#e74c3c' : '#f39c12'
        }}>
          {(service.status || 'pending').toUpperCase()}
        </span>
      </div>
      <div style={styles.planDetails}>
        <p><strong>Description:</strong> {service.description || 'No description'}</p>
        {service.product_type && <p><strong>Product:</strong> {service.product_type}</p>}
        {service.coverage_type && <p><strong>Coverage:</strong> {service.coverage_type}</p>}
        {service.assigned_to && (
          <p><strong>Assigned To:</strong> <strong style={{color: '#27ae60'}}>{service.assigned_to}</strong></p>
        )}
        <p><strong>Status:</strong> {service.status || 'pending'}</p>
      </div>

      <div style={styles.approvalSection}>
        {service.status !== 'approved' && service.status !== 'rejected' && (
          <>
            <textarea
              placeholder="Add notes (optional)"
              value={approvalNotes[service.id] || ''}
              onChange={(e) => setApprovalNotes(prev => ({
                ...prev,
                [service.id]: e.target.value
              }))}
              style={styles.notesTextarea}
            />
            <div style={styles.buttonGroup}>
              <button
                onClick={() => handleApproveServiceRequest(service)}
                style={{...styles.approveBtn, opacity: approvingId === service.id ? 0.7 : 1}}
                disabled={approvingId === service.id}
              >
                {approvingId === service.id ? 'Processing...' : '✓ Approve'}
              </button>
              <button
                onClick={() => handleRejectServiceRequest(service)}
                style={{...styles.rejectBtn, opacity: approvingId === service.id ? 0.7 : 1}}
                disabled={approvingId === service.id}
              >
                {approvingId === service.id ? 'Processing...' : '✗ Reject'}
              </button>
            </div>
          </>
        )}
        
        {service.status === 'approved' && !service.assigned_to && (
          <button
            onClick={() => setShowAssignModal(service)}
            style={{
              ...styles.approveBtn,
              width: '100%',
              backgroundColor: '#3498db',
              opacity: approvingId === service.id ? 0.7 : 1
            }}
            disabled={approvingId === service.id}
          >
            {approvingId === service.id ? 'Processing...' : '👨‍🔧 Assign Technician'}
          </button>
        )}
        
        {(service.status === 'assigned' || service.assigned_to) && (
          <button
            onClick={() => setShowCompletionModal(service)}
            style={{
              ...styles.approveBtn,
              width: '100%',
              backgroundColor: '#27ae60',
              opacity: approvingId === service.id ? 0.7 : 1
            }}
            disabled={approvingId === service.id}
          >
            {approvingId === service.id ? 'Processing...' : '✓ Mark Complete'}
          </button>
        )}
      </div>
    </div>
  );

  if (loading) return <div style={styles.container}><p>Loading approvals...</p></div>;

  return (
    <div style={styles.container}>
      <button
        onClick={() => onNavigate('dashboard')}
        style={styles.backButton}
      >
        ← Back to Dashboard
      </button>

      <h2 style={styles.title}>📋 Admin Approvals</h2>

      {success && <div style={styles.successMessage}>{success}</div>}
      {error && <div style={styles.errorMessage}>{error}</div>}

      <button
        onClick={fetchPendingApprovals}
        style={styles.refreshButton}
      >
        🔄 Refresh
      </button>

      <div style={{...styles.statsBox, backgroundColor: '#ecf0f1', padding: '15px', borderRadius: '8px', marginBottom: '20px'}}>
        <strong>📊 Data Status:</strong>
        <div style={{marginTop: '8px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px'}}>
          <div>✓ Pending AMC: {pendingAMC.length}</div>
          <div>✓ Pending MPL: {pendingMPL.length}</div>
          <div>✓ Renewals: {pendingRenewals.length}</div>
          <div>✓ Services: {pendingAMCServices.length + pendingMPLServices.length}</div>
        </div>
        {(pendingAMC.length + pendingMPL.length + pendingAMCServices.length + pendingMPLServices.length) === 0 && (
          <div style={{marginTop: '10px', color: '#e74c3c', fontWeight: 'bold'}}>
            ⚠️ No data found. <br />
            <span style={{fontSize: '11px', fontWeight: 'normal'}}>
              1. Check your browser console (F12) for error messages<br />
              2. Ensure backend is running at {process.env.REACT_APP_API_URL || 'http://localhost:8000'}<br />
              3. Verify you're logged in as an admin user<br />
              4. Click "Refresh" button to reload data<br />
            </span>
          </div>
        )}
      </div>

      <div style={styles.tabs}>
        <button
          onClick={() => { setActiveTab('amc'); setActiveStatus('pending'); }}
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'amc' && activeStatus === 'pending' ? '#3498db' : '#bdc3c7'
          }}
        >
          AMC Plans
        </button>
        <button
          onClick={() => { setActiveTab('mpl'); setActiveStatus('pending'); }}
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'mpl' && activeStatus === 'pending' ? '#3498db' : '#bdc3c7'
          }}
        >
          MPL Plans
        </button>
        <button
          onClick={() => { setActiveTab('renewal'); setActiveStatus('pending'); }}
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'renewal' && activeStatus === 'pending' ? '#27ae60' : '#bdc3c7'
          }}
        >
          Renewals
        </button>
        <button
          onClick={() => { setActiveTab('service'); setActiveStatus('pending'); }}
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'service' && activeStatus === 'pending' ? '#e74c3c' : '#bdc3c7',
            position: 'relative'
          }}
        >
          Service Requests
          {(pendingAMCServices.length + pendingMPLServices.length) > 0 && (
            <span style={{
              position: 'absolute',
              top: '-8px',
              right: '-8px',
              backgroundColor: '#e74c3c',
              color: 'white',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 'bold'
            }}>
              {pendingAMCServices.length + pendingMPLServices.length}
            </span>
          )}
        </button>
      </div>

      <div style={styles.statusTabs}>
        <button
          onClick={() => setActiveStatus('pending')}
          style={{
            ...styles.statusBtn,
            backgroundColor: activeStatus === 'pending' ? '#f39c12' : '#ecf0f1',
            color: activeStatus === 'pending' ? 'white' : '#7f8c8d'
          }}
        >
          📋 Pending
        </button>
        <button
          onClick={() => setActiveStatus('approved')}
          style={{
            ...styles.statusBtn,
            backgroundColor: activeStatus === 'approved' ? '#27ae60' : '#ecf0f1',
            color: activeStatus === 'approved' ? 'white' : '#7f8c8d'
          }}
        >
          ✓ Approved
        </button>
        <button
          onClick={() => setActiveStatus('rejected')}
          style={{
            ...styles.statusBtn,
            backgroundColor: activeStatus === 'rejected' ? '#e74c3c' : '#ecf0f1',
            color: activeStatus === 'rejected' ? 'white' : '#7f8c8d'
          }}
        >
          ✗ Rejected
        </button>
      </div>

      <div style={styles.plansContainer}>
        {activeTab === 'amc' && (
          <>
            {activeStatus === 'pending' && (
              <>
                {pendingAMC.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No pending AMC plan approvals</p>
                  </div>
                ) : (
                  pendingAMC.map(plan => renderPlanCard(plan, 'amc'))
                )}
              </>
            )}
            {activeStatus === 'approved' && (
              <>
                {approvedAMC.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No approved AMC plans</p>
                  </div>
                ) : (
                  approvedAMC.map(plan => renderPlanCard(plan, 'amc', true))
                )}
              </>
            )}
            {activeStatus === 'rejected' && (
              <>
                {rejectedAMC.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No rejected AMC plans</p>
                  </div>
                ) : (
                  rejectedAMC.map(plan => renderPlanCard(plan, 'amc', true))
                )}
              </>
            )}
          </>
        )}

        {activeTab === 'mpl' && (
          <>
            {activeStatus === 'pending' && (
              <>
                {pendingMPL.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No pending MPL plan approvals</p>
                  </div>
                ) : (
                  pendingMPL.map(plan => renderPlanCard(plan, 'mpl'))
                )}
              </>
            )}
            {activeStatus === 'approved' && (
              <>
                {approvedMPL.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No approved MPL plans</p>
                  </div>
                ) : (
                  approvedMPL.map(plan => renderPlanCard(plan, 'mpl', true))
                )}
              </>
            )}
            {activeStatus === 'rejected' && (
              <>
                {rejectedMPL.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No rejected MPL plans</p>
                  </div>
                ) : (
                  rejectedMPL.map(plan => renderPlanCard(plan, 'mpl', true))
                )}
              </>
            )}
          </>
        )}

        {activeTab === 'renewal' && (
          <>
            {pendingRenewals.length === 0 ? (
              <div style={styles.emptyState}>
                <p>No pending renewal requests</p>
              </div>
            ) : (
              pendingRenewals.map(renewal => renderRenewalCard(renewal))
            )}
          </>
        )}

        {activeTab === 'service' && (
          <>
            {activeStatus === 'pending' && (
              <>
                <h3 style={styles.sectionTitle}>AMC Service Requests</h3>
                {pendingAMCServices.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No pending AMC service requests</p>
                  </div>
                ) : (
                  pendingAMCServices.map(service => renderAMCServiceCard(service))
                )}
                
                <h3 style={styles.sectionTitle}>MPL Service Requests</h3>
                {pendingMPLServices.length === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No pending MPL service requests</p>
                  </div>
                ) : (
                  pendingMPLServices.map(service => renderServiceRequestCard(service))
                )}
              </>
            )}
            {activeStatus === 'approved' && (
              <>
                <h3 style={styles.sectionTitle}>Approved Service Requests</h3>
                {(pendingAMCServices.filter(s => s.status === 'approved').length + 
                  pendingMPLServices.filter(s => s.status === 'approved').length) === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No approved service requests</p>
                  </div>
                ) : (
                  <>
                    {pendingAMCServices.filter(s => s.status === 'approved').map(service => renderAMCServiceCard(service))}
                    {pendingMPLServices.filter(s => s.status === 'approved').map(service => renderServiceRequestCard(service))}
                  </>
                )}
              </>
            )}
            {activeStatus === 'rejected' && (
              <>
                <h3 style={styles.sectionTitle}>Rejected Service Requests</h3>
                {(pendingAMCServices.filter(s => s.status === 'rejected').length + 
                  pendingMPLServices.filter(s => s.status === 'rejected').length) === 0 ? (
                  <div style={styles.emptyState}>
                    <p>No rejected service requests</p>
                  </div>
                ) : (
                  <>
                    {pendingAMCServices.filter(s => s.status === 'rejected').map(service => renderAMCServiceCard(service))}
                    {pendingMPLServices.filter(s => s.status === 'rejected').map(service => renderServiceRequestCard(service))}
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>

      {showCompletionModal && typeof showCompletionModal === 'object' && (
        <div style={styles.modalOverlay} onClick={() => setShowCompletionModal(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Complete Service Request</h3>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>Completion Notes</label>
              <textarea
                value={completionData[showCompletionModal.id]?.notes || ''}
                onChange={(e) => setCompletionData(prev => ({
                  ...prev,
                  [showCompletionModal.id]: {
                    ...prev[showCompletionModal.id],
                    notes: e.target.value
                  }
                }))}
                style={{...styles.textarea, minHeight: '80px'}}
                placeholder="Add completion notes..."
              />
            </div>

            <div style={styles.modalButtonGroup}>
              <button
                onClick={() => setShowCompletionModal(null)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                onClick={() => handleCompleteAMCServiceRequest(showCompletionModal)}
                style={styles.submitBtn}
                disabled={approvingId === showCompletionModal.id}
              >
                {approvingId === showCompletionModal.id ? 'Saving...' : 'Complete Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAssignModal && typeof showAssignModal === 'object' && (
        <div style={styles.modalOverlay} onClick={() => setShowAssignModal(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Assign Technician</h3>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>Technician Name *</label>
              <input
                type="text"
                value={technicianAssignData[showAssignModal.id]?.technician_name || ''}
                onChange={(e) => setTechnicianAssignData(prev => ({
                  ...prev,
                  [showAssignModal.id]: {
                    ...prev[showAssignModal.id],
                    technician_name: e.target.value
                  }
                }))}
                style={styles.input}
                placeholder="Enter technician name"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Technician Phone *</label>
              <input
                type="tel"
                value={technicianAssignData[showAssignModal.id]?.technician_phone || ''}
                onChange={(e) => setTechnicianAssignData(prev => ({
                  ...prev,
                  [showAssignModal.id]: {
                    ...prev[showAssignModal.id],
                    technician_phone: e.target.value
                  }
                }))}
                style={styles.input}
                placeholder="Enter phone number"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Notes (Optional)</label>
              <textarea
                value={technicianAssignData[showAssignModal.id]?.notes || ''}
                onChange={(e) => setTechnicianAssignData(prev => ({
                  ...prev,
                  [showAssignModal.id]: {
                    ...prev[showAssignModal.id],
                    notes: e.target.value
                  }
                }))}
                style={{...styles.textarea, minHeight: '60px'}}
                placeholder="Add any notes for the technician"
              />
            </div>

            <div style={styles.modalButtonGroup}>
              <button
                onClick={() => setShowAssignModal(null)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                onClick={() => handleAssignTechnician(showAssignModal)}
                style={styles.submitBtn}
                disabled={approvingId === showAssignModal.id}
              >
                {approvingId === showAssignModal.id ? 'Assigning...' : 'Assign Technician'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '20px',
    maxWidth: '1200px',
    margin: '0 auto',
    backgroundColor: '#f5f6fa',
    minHeight: '100vh'
  },
  title: {
    color: '#2c3e50',
    fontSize: '24px',
    marginBottom: '20px',
    textAlign: 'center'
  },
  backButton: {
    padding: '8px 16px',
    backgroundColor: '#95a5a6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginBottom: '20px',
    fontSize: '14px'
  },
  refreshButton: {
    padding: '10px 20px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginBottom: '20px',
    width: '100%',
    fontSize: '14px'
  },
  statsBox: {
    backgroundColor: '#ecf0f1',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '20px'
  },
  tabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '15px',
    flexWrap: 'wrap'
  },
  tabBtn: {
    padding: '10px 20px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '13px'
  },
  statusTabs: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  },
  statusBtn: {
    padding: '8px 16px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '12px'
  },
  plansContainer: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  planCard: {
    backgroundColor: '#f8f9fa',
    border: '1px solid #e0e0e0',
    borderRadius: '6px',
    padding: '15px',
    marginBottom: '15px'
  },
  planHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  planName: {
    margin: 0,
    color: '#2c3e50'
  },
  badge: {
    padding: '4px 12px',
    borderRadius: '20px',
    color: 'white',
    fontSize: '11px',
    fontWeight: 'bold'
  },
  planDetails: {
    marginBottom: '10px',
    color: '#555',
    fontSize: '13px'
  },
  userInfo: {
    marginTop: '10px',
    paddingTop: '10px',
    borderTop: '1px solid #ddd',
    color: '#7f8c8d',
    fontSize: '12px'
  },
  approvalSection: {
    marginTop: '15px',
    paddingTop: '15px',
    borderTop: '1px solid #ddd'
  },
  notesTextarea: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    marginBottom: '10px',
    fontSize: '13px',
    minHeight: '60px',
    fontFamily: 'Arial, sans-serif'
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px'
  },
  approveBtn: {
    flex: 1,
    padding: '8px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  rejectBtn: {
    flex: 1,
    padding: '8px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 'bold'
  },
  sectionTitle: {
    color: '#2c3e50',
    marginTop: '20px',
    marginBottom: '15px',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  emptyState: {
    textAlign: 'center',
    padding: '30px',
    color: '#7f8c8d',
    backgroundColor: '#ecf0f1',
    borderRadius: '4px'
  },
  successMessage: {
    backgroundColor: '#d4edda',
    color: '#155724',
    padding: '12px',
    borderRadius: '4px',
    marginBottom: '15px',
    border: '1px solid #c3e6cb'
  },
  errorMessage: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
    padding: '12px',
    borderRadius: '4px',
    marginBottom: '15px',
    border: '1px solid #f5c6cb'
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
    zIndex: 1000
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '30px',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
  },
  modalTitle: {
    marginTop: 0,
    color: '#2c3e50',
    marginBottom: '20px'
  },
  formGroup: {
    marginBottom: '15px'
  },
  label: {
    display: 'block',
    marginBottom: '5px',
    color: '#2c3e50',
    fontWeight: 'bold',
    fontSize: '13px'
  },
  input: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '13px',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '13px',
    boxSizing: 'border-box',
    fontFamily: 'Arial, sans-serif'
  },
  modalButtonGroup: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px'
  },
  cancelBtn: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#95a5a6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  submitBtn: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold'
  }
};

export default AdminApprovals;

// API service for communicating with FastAPI backend
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

const api = {
  // ============ AUTHENTICATION ============
  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Registration failed');
    }
    return response.json();
  },

  login: async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Login failed');
    }
    const data = await response.json();
    localStorage.setItem('access_token', data.access_token);
    return data;
  },

  logout: () => {
    localStorage.removeItem('access_token');
  },

  getCurrentUser: async () => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch current user');
    return response.json();
  },

  // ============ USERS ============
  getUser: async (userId) => {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch user');
    return response.json();
  },

  updateUser: async (userId, userData) => {
    const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(userData)
    });
    if (!response.ok) throw new Error('Failed to update user');
    return response.json();
  },

  // ============ AMC PLANS ============
  getAMCPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/amc-plans`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch AMC plans');
    return response.json();
  },

  getAMCPlan: async (planId) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch AMC plan');
    return response.json();
  },

  createAMCPlan: async (planData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(planData)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create AMC plan');
    }
    return response.json();
  },

  updateAMCPlan: async (planId, planData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(planData)
    });
    if (!response.ok) throw new Error('Failed to update AMC plan');
    return response.json();
  },

  deleteAMCPlan: async (planId) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete AMC plan');
    return null;
  },

  // ============ MPL PLANS ============
  getMPLPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch MPL plans');
    return response.json();
  },

  getMPLPlan: async (planId) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/${planId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch MPL plan');
    return response.json();
  },

  createMPLPlan: async (planData) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(planData)
    });
    if (!response.ok) throw new Error('Failed to create MPL plan');
    return response.json();
  },

  updateMPLPlan: async (planId, planData) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/${planId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(planData)
    });
    if (!response.ok) throw new Error('Failed to update MPL plan');
    return response.json();
  },

  deleteMPLPlan: async (planId) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/${planId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete MPL plan');
    return null;
  },

  // ============ MPL SERVICE REQUESTS ============
  createMPLServiceRequest: async (planId, requestData) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/${planId}/service-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(requestData)
    });
    if (!response.ok) {
      try {
        const error = await response.json();
        throw new Error(error.detail || JSON.stringify(error) || 'Failed to create service request');
      } catch (e) {
        throw new Error(`Failed to create service request: ${response.status} ${response.statusText}`);
      }
    }
    return response.json();
  },

  uploadMPLVideo: async (formData) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/upload-video`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
      },
      body: formData
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to upload video');
    }
    return response.json();
  },

  processMPLPayment: async (planId, paymentData) => {
    const response = await fetch(`${API_BASE_URL}/mpl-plans/${planId}/payment`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(paymentData)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to process payment');
    }
    return response.json();
  },

  // ============ SERVICE REQUESTS ============
  createServiceRequest: async (planId, requestData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(requestData)
    });
    if (!response.ok) throw new Error('Failed to create service request');
    return response.json();
  },

  getServiceRequests: async (planId) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch service requests');
    return response.json();
  },

  getServiceRequest: async (planId, requestId) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch service request');
    return response.json();
  },

  updateServiceRequest: async (planId, requestId, requestData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(requestData)
    });
    if (!response.ok) throw new Error('Failed to update service request');
    return response.json();
  },

  deleteServiceRequest: async (planId, requestId) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete service request');
    return null;
  },

  // ============ RENEWAL REQUESTS ============
  createRenewalRequest: async (planId, renewalData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/renewal-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(renewalData)
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to create renewal request');
    }
    return response.json();
  },

  getRenewalRequests: async () => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/renewal-requests`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch renewal requests');
    return response.json();
  },

  getPendingRenewalRequests: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/renewal-requests/pending`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch pending renewal requests');
    return response.json();
  },

  approveRenewalRequest: async (requestId, approvalData) => {
    const response = await fetch(`${API_BASE_URL}/admin/renewal-requests/${requestId}/approve`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(approvalData)
    });
    if (!response.ok) throw new Error('Failed to approve renewal request');
    return response.json();
  },

  rejectRenewalRequest: async (requestId, rejectionData) => {
    const response = await fetch(`${API_BASE_URL}/admin/renewal-requests/${requestId}/reject`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(rejectionData)
    });
    if (!response.ok) throw new Error('Failed to reject renewal request');
    return response.json();
  },

  // ============ ADMIN APPROVAL ============
  getPendingAMCPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-plans/pending`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch pending AMC plans');
    return response.json();
  },

  getApprovedAMCPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-plans/approved`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch approved AMC plans');
    return response.json();
  },

  getRejectedAMCPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-plans/rejected`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch rejected AMC plans');
    return response.json();
  },

  getPendingMPLPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-plans/pending`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch pending MPL plans');
    return response.json();
  },

  getApprovedMPLPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-plans/approved`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch approved MPL plans');
    return response.json();
  },

  getRejectedMPLPlans: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-plans/rejected`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch rejected MPL plans');
    return response.json();
  },

  // ============ AMC SERVICE REQUESTS - ADMIN ============
  getPendingAMCServiceRequests: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-service-requests/pending`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch pending AMC service requests');
    return response.json();
  },

  approveAMCServiceRequest: async (requestId, approvalData) => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-service-requests/${requestId}/approve`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(approvalData || {})
    });
    if (!response.ok) throw new Error('Failed to approve AMC service request');
    return response.json();
  },

  rejectAMCServiceRequest: async (requestId, rejectionData) => {
    const response = await fetch(`${API_BASE_URL}/admin/amc-service-requests/${requestId}/reject`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(rejectionData || {})
    });
    if (!response.ok) throw new Error('Failed to reject AMC service request');
    return response.json();
  },

  // ============ MPL SERVICE REQUESTS - ADMIN ============
  getPendingMPLServiceRequests: async () => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-service-requests/pending`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to fetch pending MPL service requests');
    return response.json();
  },

  approveMPLServiceRequest: async (requestId, approvalData) => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-service-requests/${requestId}/complete`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'approved',
        completion_notes: approvalData.approval_notes || '',
        ...approvalData
      })
    });
    if (!response.ok) throw new Error('Failed to approve MPL service request');
    return response.json();
  },

  rejectMPLServiceRequest: async (requestId, rejectionData) => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-service-requests/${requestId}/complete`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'rejected',
        completion_notes: rejectionData.rejection_notes || '',
        ...rejectionData
      })
    });
    if (!response.ok) throw new Error('Failed to reject MPL service request');
    return response.json();
  },

  assignTechnicianToMPLService: async (requestId, assignmentData) => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-service-requests/${requestId}/complete`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'assigned',
        technician_name: assignmentData.technician_name,
        technician_phone: assignmentData.technician_phone,
        notes: assignmentData.notes || ''
      })
    });
    if (!response.ok) throw new Error('Failed to assign technician to MPL service');
    return response.json();
  },

  completeMPLServiceRequest: async (requestId, completionData) => {
    const response = await fetch(`${API_BASE_URL}/admin/mpl-service-requests/${requestId}/complete`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'completed',
        completion_notes: completionData.notes || '',
        ...completionData
      })
    });
    if (!response.ok) throw new Error('Failed to complete service request');
    return response.json();
  },

  approvePlan: async (planType, planId, approvalData) => {
    const endpoint = planType === 'amc' ? 'amc-plans' : 'mpl-plans';
    const response = await fetch(`${API_BASE_URL}/admin/${endpoint}/${planId}/approve`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(approvalData)
    });
    if (!response.ok) throw new Error('Failed to approve plan');
    return response.json();
  },

  // ============ AMC SERVICE REQUEST ADMIN OPERATIONS ============
  approveServiceRequest: async (planId, requestId, approvalData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'approved',
        ...approvalData
      })
    });
    if (!response.ok) throw new Error('Failed to approve service request');
    return response.json();
  },

  rejectServiceRequest: async (planId, requestId, rejectionData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'rejected',
        ...rejectionData
      })
    });
    if (!response.ok) throw new Error('Failed to reject service request');
    return response.json();
  },

  assignTechnicianToService: async (planId, requestId, assignmentData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'assigned',
        technician_name: assignmentData.technician_name,
        technician_phone: assignmentData.technician_phone,
        notes: assignmentData.notes || ''
      })
    });
    if (!response.ok) throw new Error('Failed to assign technician');
    return response.json();
  },

  completeServiceRequest: async (planId, requestId, completionData) => {
    const response = await fetch(`${API_BASE_URL}/amc-plans/${planId}/service-requests/${requestId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        status: 'completed',
        completion_notes: completionData.notes || ''
      })
    });
    if (!response.ok) throw new Error('Failed to complete service request');
    return response.json();
  }
};

export default api;

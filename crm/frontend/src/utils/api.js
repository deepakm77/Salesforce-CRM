import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('crm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('crm_token');
      localStorage.removeItem('crm_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
};

// ── Leads ─────────────────────────────────────────────────────
export const leadsAPI = {
  getAll: (params) => api.get('/leads', { params }),
  getKanban: () => api.get('/leads/kanban'),
  getById: (id) => api.get(`/leads/${id}`),
  create: (data) => api.post('/leads', data),
  update: (id, data) => api.put(`/leads/${id}`, data),
  updateStatus: (id, status) => api.patch(`/leads/${id}/status`, { status }),
  delete: (id) => api.delete(`/leads/${id}`),
  import: (formData) => api.post('/leads/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ── Interactions ──────────────────────────────────────────────
export const interactionsAPI = {
  getAll: (params) => api.get('/interactions', { params }),
  create: (data) => api.post('/interactions', data),
  update: (id, data) => api.put(`/interactions/${id}`, data),
  delete: (id) => api.delete(`/interactions/${id}`),
};

// ── Meetings ──────────────────────────────────────────────────
export const meetingsAPI = {
  getAll: (params) => api.get('/meetings', { params }),
  create: (data) => api.post('/meetings', data),
  update: (id, data) => api.put(`/meetings/${id}`, data),
  delete: (id) => api.delete(`/meetings/${id}`),
};

// ── Analytics ─────────────────────────────────────────────────
export const analyticsAPI = {
  getSummary: () => api.get('/analytics/summary'),
  getPipeline: () => api.get('/analytics/pipeline'),
  getSourcePerformance: () => api.get('/analytics/source-performance'),
  getTeamPerformance: () => api.get('/analytics/team-performance'),
  getWinLoss: () => api.get('/analytics/win-loss'),
  export: (type) => api.get(`/analytics/export?type=${type}`, { responseType: 'blob' }),
};

// ── Users ─────────────────────────────────────────────────────
export const usersAPI = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  getActivityLog: (params) => api.get('/users/activity-log', { params }),
};

// ── Documents ─────────────────────────────────────────────────
export const documentsAPI = {
  upload: (leadId, formData) => api.post(`/uploads/leads/${leadId}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/uploads/documents/${id}`),
};

export default api;

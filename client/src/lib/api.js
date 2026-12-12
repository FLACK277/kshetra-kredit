import axios from 'axios';

export const API_BASE_URL =
  typeof __KSHETRA_API_BASE__ !== 'undefined'
    ? __KSHETRA_API_BASE__
    : 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('kk_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.data?.errors?.[0]?.message) {
    return error.response.data.errors[0].message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export function formatINR(amount, options = {}) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: options.decimals ?? 0,
    minimumFractionDigits: options.decimals ?? 0
  }).format(num);
}

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data)
};

export const loansAPI = {
  getAll: (params = {}) => api.get('/loans', { params }).then((res) => res.data),
  getById: (id) => api.get(`/loans/${id}`).then((res) => res.data),
  create: (payload) => api.post('/loans', payload).then((res) => res.data),
  fund: (id, amount) => api.post(`/loans/${id}/fund`, { amount }).then((res) => res.data),
  repay: (id, amount) => api.post(`/loans/${id}/repay`, { amount }).then((res) => res.data)
};

export const dashboardAPI = {
  getMyLoans: (params = {}) => api.get('/dashboard/my-loans', { params }).then((res) => res.data),
  getMyInvestments: (params = {}) =>
    api.get('/dashboard/my-investments', { params }).then((res) => res.data),
  getStats: () => api.get('/dashboard/stats').then((res) => res.data)
};

export const repaymentsAPI = {
  getMySchedule: () => api.get('/repayments/my-schedule').then((res) => res.data),
  payInstallment: (id) => api.post(`/repayments/${id}/pay`).then((res) => res.data)
};

export const chatbotAPI = {
  sendMessage: (message, language = 'en') =>
    api.post('/chatbot/message', { message, language }).then((res) => res.data)
};

export default api;

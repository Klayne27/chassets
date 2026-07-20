import { api } from './client.js';

export const authApi = {
  status: () => api.get('/auth/status').then((r) => r.data),
  setup: (body) => api.post('/auth/setup', body).then((r) => r.data), // { name, pin }
  unlock: (userId, pin) => api.post('/auth/unlock', { userId, pin }).then((r) => r.data),
  changePin: (body) => api.post('/auth/change-pin', body).then((r) => r.data),
};

export const meApi = {
  get: () => api.get('/me').then((r) => r.data),
  update: (body) => api.patch('/me', body).then((r) => r.data),
};

export const accountsApi = {
  list: (includeArchived = false) =>
    api.get('/accounts', { params: { includeArchived } }).then((r) => r.data),
  create: (body) => api.post('/accounts', body).then((r) => r.data),
  update: (id, body) => api.patch(`/accounts/${id}`, body).then((r) => r.data),
  archive: (id) => api.delete(`/accounts/${id}`).then((r) => r.data),
};

export const categoriesApi = {
  list: () => api.get('/categories').then((r) => r.data),
  create: (body) => api.post('/categories', body).then((r) => r.data),
  update: (id, body) => api.patch(`/categories/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const transactionsApi = {
  list: (params) => api.get('/transactions', { params }).then((r) => r.data),
  create: (body) => api.post('/transactions', body).then((r) => r.data),
  update: (id, body) => api.patch(`/transactions/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/transactions/${id}`).then((r) => r.data),
};

export const uploadsApi = {
  receipt: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post('/uploads/receipt', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
};

export const budgetsApi = {
  list: (month) => api.get('/budgets', { params: { month } }).then((r) => r.data),
  upsert: (categoryId, amount) =>
    api.put(`/budgets/${categoryId}`, { amount }).then((r) => r.data),
  remove: (categoryId) => api.delete(`/budgets/${categoryId}`).then((r) => r.data),
};

export const statsApi = {
  summary: (params) => api.get('/stats/summary', { params }).then((r) => r.data),
  byCategory: (params) => api.get('/stats/by-category', { params }).then((r) => r.data),
  byTag: (params) => api.get('/stats/by-tag', { params }).then((r) => r.data),
  balanceHistory: (params) => api.get('/stats/balance-history', { params }).then((r) => r.data),
  incomeVsExpense: (granularity) =>
    api.get('/stats/income-vs-expense', { params: { granularity } }).then((r) => r.data),
  monthlySummary: (month) =>
    api.get('/stats/monthly-summary', { params: { month } }).then((r) => r.data),
  byDay: (params) => api.get('/stats/by-day', { params }).then((r) => r.data),
  calendar: (month) => api.get('/stats/calendar', { params: { month } }).then((r) => r.data),
};

export const tagsApi = {
  list: () => api.get('/tags').then((r) => r.data),
  create: (body) => api.post('/tags', body).then((r) => r.data),
  update: (id, body) => api.patch(`/tags/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/tags/${id}`).then((r) => r.data),
};

export const recurringApi = {
  list: () => api.get('/recurring').then((r) => r.data),
  create: (body) => api.post('/recurring', body).then((r) => r.data),
  update: (id, body) => api.patch(`/recurring/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/recurring/${id}`).then((r) => r.data),
  postNow: (id) => api.post(`/recurring/${id}/post-now`).then((r) => r.data),
};

export const loansApi = {
  list: () => api.get('/loans').then((r) => r.data),
  create: (body) => api.post('/loans', body).then((r) => r.data),
  update: (id, body) => api.patch(`/loans/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/loans/${id}`).then((r) => r.data),
  addRepayment: (id, body) => api.post(`/loans/${id}/repayments`, body).then((r) => r.data),
  removeRepayment: (id, repaymentId) =>
    api.delete(`/loans/${id}/repayments/${repaymentId}`).then((r) => r.data),
};

export const pushApi = {
  publicKey: () => api.get('/push/public-key').then((r) => r.data),
  subscribe: (subscription) => api.post('/push/subscribe', subscription).then((r) => r.data),
  unsubscribe: (endpoint) =>
    api.delete('/push/subscribe', { data: { endpoint } }).then((r) => r.data),
};

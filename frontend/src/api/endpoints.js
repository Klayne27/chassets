import { api } from './client.js';

export const authApi = {
  status: () => api.get('/auth/status').then((r) => r.data),
  setup: (body) => api.post('/auth/setup', body).then((r) => r.data),
  unlock: (pin) => api.post('/auth/unlock', { pin }).then((r) => r.data),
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

export const tagsApi = {
  list: () => api.get('/tags').then((r) => r.data),
  create: (body) => api.post('/tags', body).then((r) => r.data),
  update: (id, body) => api.patch(`/tags/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/tags/${id}`).then((r) => r.data),
};

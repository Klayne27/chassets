import axios from 'axios';
import { getToken, clearToken } from '../lib/auth.js';
import { useLockStore } from '../stores/lockStore.js';

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      clearToken();
      useLockStore.getState().lock();
    }
    return Promise.reject(err);
  }
);

export const apiErrorMessage = (err) => {
  if (err && !err.response) return "You're offline — check your connection";
  return err?.response?.data?.error?.message || err?.message || 'Something went wrong';
};

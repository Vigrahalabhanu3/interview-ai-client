// ============================================
// api.js - Axios Instance with Auth Interceptor
// ============================================
// Creates a reusable Axios instance that auto-attaches
// the JWT token to every request.
// Reference: axios.create(), interceptors - reference-javascript.md
// ============================================

import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Prevent duplicate concurrent GETs (including React StrictMode's development
// double effects). Each caller shares the same promise; failed requests are
// removed immediately so the UI's Retry action can issue a fresh request.
const inFlightGets = new Map();

export const dedupeGet = (url, config = {}) => {
  const params = config.params || {};
  const key = `${url}?${new URLSearchParams(Object.entries(params).sort()).toString()}`;
  const existing = inFlightGets.get(key);
  if (existing) return existing;

  const request = API.get(url, config)
    .finally(() => inFlightGets.delete(key));
  inFlightGets.set(key, request);
  return request;
};

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default API;

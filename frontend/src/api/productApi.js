import { apiFetch } from './httpClient';

export const listActiveProductsRequest = (accessToken) =>
  apiFetch('/api/v1/products', { accessToken });

export const listAllProductsRequest = (accessToken) =>
  apiFetch('/api/v1/products/all', { accessToken });

export const createProductRequest = (product, accessToken) =>
  apiFetch('/api/v1/products', { method: 'POST', body: product, accessToken });

export const updateProductRequest = (id, product, accessToken) =>
  apiFetch(`/api/v1/products/${id}`, { method: 'PUT', body: product, accessToken });

export const updateProductStatusRequest = (id, status, accessToken) =>
  apiFetch(`/api/v1/products/${id}/status?status=${status}`, { method: 'PATCH', accessToken });

export const deleteProductRequest = (id, accessToken) =>
  apiFetch(`/api/v1/products/${id}`, { method: 'DELETE', accessToken });

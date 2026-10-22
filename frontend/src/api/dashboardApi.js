import { apiFetch } from './httpClient';

export const dashboardStatsRequest = (accessToken) =>
  apiFetch('/api/v1/dashboard/stats', { accessToken });

export const dashboardSalesByProductRequest = (accessToken) =>
  apiFetch('/api/v1/dashboard/sales-by-product', { accessToken });

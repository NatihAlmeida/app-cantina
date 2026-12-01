import { apiFetch } from './httpClient';

export const dashboardStatsRequest = (accessToken) =>
  apiFetch('/api/v1/dashboard/stats', { accessToken });

export const dashboardSalesByProductRequest = (accessToken, filters = {}) => {
  const params = new URLSearchParams();

  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.productId) params.set('productId', String(filters.productId));

  const query = params.toString();
  const endpoint = `/api/v1/dashboard/sales-by-product${query ? `?${query}` : ''}`;
  return apiFetch(endpoint, { accessToken });
};

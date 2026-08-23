import { apiFetch } from './httpClient';

export const dashboardStatsRequest = (accessToken) =>
  apiFetch('/api/v1/dashboard/stats', { accessToken });

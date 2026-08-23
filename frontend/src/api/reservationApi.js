import { apiFetch } from './httpClient';

export const createReservationRequest = (payload, accessToken) =>
  apiFetch('/api/v1/reservations', { method: 'POST', body: payload, accessToken });

export const myReservationsRequest = (accessToken) =>
  apiFetch('/api/v1/reservations/me', { accessToken });

export const cancelReservationRequest = (id, accessToken) =>
  apiFetch(`/api/v1/reservations/${id}`, { method: 'DELETE', accessToken });

export const searchReservationsRequest = ({ search = '', status, page = 0, size = 10 }, accessToken) => {
  const params = new URLSearchParams({ search, page: String(page), size: String(size) });
  if (status) params.set('status', status);
  return apiFetch(`/api/v1/reservations?${params.toString()}`, { accessToken });
};

export const markPickedUpRequest = (id, accessToken) =>
  apiFetch(`/api/v1/reservations/${id}/picked-up`, { method: 'PATCH', accessToken });

export const markNotPickedUpRequest = (id, accessToken) =>
  apiFetch(`/api/v1/reservations/${id}/not-picked-up`, { method: 'PATCH', accessToken });

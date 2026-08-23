import { apiFetch } from './httpClient';

export const notificationFeedRequest = ({ page = 0, size = 20 } = {}, accessToken) =>
  apiFetch(`/api/v1/notifications?page=${page}&size=${size}`, { accessToken });

export const markNotificationReadRequest = (id, accessToken) =>
  apiFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH', accessToken });

export const markAllNotificationsReadRequest = (accessToken) =>
  apiFetch('/api/v1/notifications/read-all', { method: 'PATCH', accessToken });

export const deleteNotificationRequest = (id, accessToken) =>
  apiFetch(`/api/v1/notifications/${id}`, { method: 'DELETE', accessToken });

export const sendCriticalAlertRequest = ({ studentId, message }, accessToken) =>
  apiFetch('/api/v1/notifications/critical', {
    method: 'POST',
    body: { studentId, message },
    accessToken,
  });

export const streamTicketRequest = (accessToken) =>
  apiFetch('/api/v1/notifications/stream-ticket', { accessToken });

import { apiFetch } from './httpClient';

export const listStudentsRequest = (accessToken) =>
  apiFetch('/api/v1/admin/students', { accessToken });

export const unblockStudentRequest = (id, accessToken) =>
  apiFetch(`/api/v1/admin/students/${id}/unblock`, { method: 'PATCH', accessToken });

export const blockStudentRequest = (id, reason, accessToken) =>
  apiFetch(`/api/v1/admin/students/${id}/block${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`, {
    method: 'PATCH',
    accessToken,
  });

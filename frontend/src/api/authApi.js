import { apiFetch } from './httpClient';

export const loginRequest = (identifier, password, role) =>
  apiFetch(role === 'admin' ? '/api/v1/auth/admin/login' : '/api/v1/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });

export const registerRequest = ({ name, email, matricula, password }) =>
  apiFetch('/api/v1/auth/register', {
    method: 'POST',
    body: { name, email, matricula, password },
  });

export const refreshRequest = (refreshToken) =>
  apiFetch('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  });

export const logoutRequest = (accessToken) =>
  apiFetch('/api/v1/auth/logout', { method: 'POST', accessToken });

export const forgotPasswordRequest = (email) =>
  apiFetch('/api/v1/auth/password/forgot', {
    method: 'POST',
    body: { email },
  });

export const resetPasswordRequest = (token, password) =>
  apiFetch('/api/v1/auth/password/reset', {
    method: 'POST',
    body: { token, password },
  });

export const updateProfileRequest = ({ name, profilePicture }, accessToken) =>
  apiFetch('/api/v1/auth/me', {
    method: 'PUT',
    body: { name, profilePicture },
    accessToken,
  });

export const changePasswordRequest = ({ currentPassword, newPassword }, accessToken) =>
  apiFetch('/api/v1/auth/me/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
    accessToken,
  });

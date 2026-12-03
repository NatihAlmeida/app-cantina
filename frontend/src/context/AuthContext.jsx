/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useState } from 'react';
import { ApiError } from '../api/httpClient';
import {
  loginRequest,
  registerRequest,
  refreshRequest,
  logoutRequest,
  forgotPasswordRequest,
  resetPasswordRequest,
  updateProfileRequest,
  changePasswordRequest,
} from '../api/authApi';
import { getAccessToken, setAccessToken } from '../api/tokenStore';

export const AuthContext = createContext();

const STORAGE_KEYS = {
  session: 'authSession',
  refreshToken: 'cantina.refreshToken',
};

const normalizeUser = (backendUser) => {
  if (!backendUser) return null;
  return { ...backendUser, role: backendUser.role?.toLowerCase() };
};


const pendingRefreshes = new Map();

const refreshSession = (token) => {
  if (!pendingRefreshes.has(token)) {
    const request = refreshRequest(token)
      .finally(() => pendingRefreshes.delete(token));

    pendingRefreshes.set(token, request);
  }

  return pendingRefreshes.get(token);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(STORAGE_KEYS.refreshToken))
  );

  useEffect(() => {
    let active = true;

    const storedRefreshToken =
      localStorage.getItem(STORAGE_KEYS.refreshToken);

    if (!storedRefreshToken) {
      setLoading(false);
      return;
    }

    refreshSession(storedRefreshToken)
      .then((data) => {
        if (!active) return;

        if (localStorage.getItem(STORAGE_KEYS.refreshToken) !== storedRefreshToken) {
          return;
        }

        setAccessToken(data.accessToken);
        localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
        setUser(normalizeUser(data.user));
      })
      .catch((error) => {
        if (!active) return;

        if (
          localStorage.getItem(STORAGE_KEYS.refreshToken) === storedRefreshToken &&
          (error.status === 401 || error.status === 403)
        ) {
          localStorage.removeItem(STORAGE_KEYS.refreshToken);
          setAccessToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password, requestedRole = 'student') => {
    setLoading(true);
    try {
      const data = await loginRequest(email.trim(), password, requestedRole);
      setAccessToken(data.accessToken);
      localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
      const publicUser = normalizeUser(data.user);
      setUser(publicUser);
      return { success: true, user: publicUser };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const registerStudent = async ({ name, email, matricula, password }) => {
    setLoading(true);
    try {
      const data = await registerRequest({ name, email, matricula, password });
      setAccessToken(data.accessToken);
      localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
      const publicUser = normalizeUser(data.user);
      setUser(publicUser);
      return { success: true, user: publicUser };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const data = await updateProfileRequest(
        { name: profileData.name, profilePicture: profileData.profilePicture },
        getAccessToken()
      );
      setUser(normalizeUser(data));
      return true;
    } catch {
      return false;
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      await changePasswordRequest({ currentPassword, newPassword }, getAccessToken());
      return { success: true, message: 'Senha alterada com sucesso.' };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      const data = await forgotPasswordRequest(email.trim());
      return {
        success: true,
        message: data?.message || 'Se houver uma conta com este e-mail, enviaremos as instruções de recuperação.',
      };
    } catch (error) {
      // O backend continua usando resposta genérica para não revelar se a conta existe.
      // Aqui só exibimos falhas operacionais (servidor indisponível, validação etc.).
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      await resetPasswordRequest(token, newPassword);
      return { success: true, message: 'Senha redefinida com sucesso. Faça login novamente.' };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Erro inesperado.';
      return { success: false, message };
    }
  };

  const logout = () => {
    const token = getAccessToken();
    localStorage.removeItem(STORAGE_KEYS.session);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
    setAccessToken(null);
    setUser(null);
    if (token) {
      logoutRequest(token).catch(() => {});
    }
  };

  const value = {
    user,
    login,
    logout,
    loading,
    updateProfile,
    changePassword,
    requestPasswordReset,
    resetPassword,
    registerStudent,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

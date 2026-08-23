/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AuthContext } from './AuthContext';
import { BASE_URL } from '../api/httpClient';
import { getAccessToken } from '../api/tokenStore';
import {
  notificationFeedRequest,
  markNotificationReadRequest,
  markAllNotificationsReadRequest,
  deleteNotificationRequest,
  streamTicketRequest,
} from '../api/notificationApi';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [browserNotificationStatus, setBrowserNotificationStatus] = useState(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });
  const [isTabActive, setIsTabActive] = useState(() => {
    if (typeof document === 'undefined') return true;
    return document.visibilityState === 'visible' && document.hasFocus();
  });
  const eventSourceRef = useRef(null);
  const reconnectTimerRef = useRef(null);

  useEffect(() => {
    const updateTabActivity = () => {
      setIsTabActive(document.visibilityState === 'visible' && document.hasFocus());
    };

    updateTabActivity();
    document.addEventListener('visibilitychange', updateTabActivity);
    window.addEventListener('focus', updateTabActivity);
    window.addEventListener('blur', updateTabActivity);

    return () => {
      document.removeEventListener('visibilitychange', updateTabActivity);
      window.removeEventListener('focus', updateTabActivity);
      window.removeEventListener('blur', updateTabActivity);
    };
  }, []);

  // Feed inicial + conexao SSE em tempo real. Reabre o stream com um ticket
  // novo se a conexao cair (o ticket antigo pode ter expirado nesse meio tempo).
  useEffect(() => {
    let cancelled = false;

    if (!user) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setNotifications([]);
        setUnreadCount(0);
      });
      return () => {
        cancelled = true;
      };
    }

    notificationFeedRequest({ page: 0, size: 30 }, getAccessToken())
      .then((feed) => {
        if (cancelled) return;
        setNotifications(feed.content);
        setUnreadCount(feed.unreadCount);
      })
      .catch(() => {});

    const connect = () => {
      streamTicketRequest(getAccessToken())
        .then(({ ticket }) => {
          if (cancelled) return;
          const source = new EventSource(`${BASE_URL}/api/v1/notifications/stream?ticket=${ticket}`);
          eventSourceRef.current = source;

          source.addEventListener('notification', (event) => {
            const notification = JSON.parse(event.data);
            setNotifications((prev) => [notification, ...prev]);
            setUnreadCount((prev) => prev + 1);

            const isAdminAlert = user.role === 'admin' && notification.audience === 'ADMIN';
            const shouldPush =
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted' &&
              isAdminAlert &&
              !isTabActive;

            if (shouldPush) {
              new Notification('Cantina do Neném', {
                body: notification.message,
                icon: '/favicon.svg',
                tag: `cantina-${notification.type}`,
              });
            }
          });

          source.onerror = () => {
            source.close();
            if (cancelled) return;
            reconnectTimerRef.current = setTimeout(connect, 3000);
          };
        })
        .catch(() => {
          if (!cancelled) reconnectTimerRef.current = setTimeout(connect, 5000);
        });
    };

    connect();

    return () => {
      cancelled = true;
      eventSourceRef.current?.close();
      clearTimeout(reconnectTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  const requestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setBrowserNotificationStatus('unsupported');
      return 'unsupported';
    }

    if (user?.role !== 'admin') return Notification.permission;

    const permission = await Notification.requestPermission();
    setBrowserNotificationStatus(permission);
    return permission;
  };

  const isLocalNotification = (id) => typeof id === 'string' && id.startsWith('local-');

  /**
   * Notificacao que existe so no navegador de quem a criou (ex: confirmacao da
   * propria reserva do aluno) -- nunca vai pro backend, some se a pagina for
   * recarregada. Diferente das notificacoes reais, que vem do feed/SSE.
   */
  const addLocalNotification = (message) => {
    const notification = {
      id: `local-${Date.now()}`,
      message,
      type: 'LOCAL',
      audience: user?.role === 'admin' ? 'ADMIN' : 'STUDENT',
      read: false,
      createdAt: new Date().toISOString(),
      actorId: user?.id ?? null,
      actorName: user?.name ?? null,
    };
    setNotifications((prev) => [notification, ...prev]);
    setUnreadCount((prev) => prev + 1);
  };

  const markAsRead = async (id) => {
    setNotifications((prev) =>
      prev.map((notification) => (notification.id === id ? { ...notification, read: true } : notification))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    if (isLocalNotification(id)) return;
    try {
      await markNotificationReadRequest(id, getAccessToken());
    } catch {
      // melhor esforco: a UI ja refletiu, uma proxima recarga do feed corrige se falhar
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsReadRequest(getAccessToken());
    } catch {
      // idem
    }
  };

  const removeNotification = async (id) => {
    const wasUnread = notifications.find((notification) => notification.id === id)?.read === false;
    setNotifications((prev) => prev.filter((notification) => notification.id !== id));
    if (wasUnread) setUnreadCount((prev) => Math.max(0, prev - 1));
    if (isLocalNotification(id)) return;
    try {
      await deleteNotificationRequest(id, getAccessToken());
    } catch {
      // idem
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        browserNotificationStatus,
        requestBrowserNotifications,
        addLocalNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

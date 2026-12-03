import { useContext, useEffect, useRef, useState } from 'react';
import { BASE_URL } from '../api/httpClient';
import { getAccessToken } from '../api/tokenStore';
import { AuthContext } from '../context/AuthContext';

const pending = new Map();

const isInternal = (src) =>
  typeof src === 'string' &&
  /^\/api\/v1\/products\/\d+\/image\?v=[0-9a-f]+$/.test(src);

function loadImage(src) {
  const token = getAccessToken();

  if (!token) {
    return Promise.reject(new Error('Sessao ausente'));
  }

  const key = `${token}:${src}`;

  if (!pending.has(key)) {
    const request = fetch(
      `${BASE_URL.replace(/\/+$/, '')}${src}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'default',
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error('Imagem indisponivel');
        }

        return response.blob();
      })
      .finally(() => pending.delete(key));

    pending.set(key, request);
  }

  return pending.get(key);
}

export default function ProductImage({
  src,
  loading = 'lazy',
  ...props
}) {
  const { user } = useContext(AuthContext);
  const userId = user?.id;

  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(null);

  const internal = isInternal(src);

  const shouldLoad =
    loading === 'eager' ||
    visible ||
    typeof IntersectionObserver === 'undefined';

  useEffect(() => {
    if (!internal || shouldLoad) return;

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [internal, shouldLoad]);

  useEffect(() => {
    if (!internal || !shouldLoad || !userId) return;

    let active = true;
    let objectUrl;

    loadImage(src)
      .then((blob) => {
        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setLoaded({
          source: src,
          userId,
          url: objectUrl,
        });
      })
      .catch(() => {
        if (active) setLoaded(null);
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, internal, shouldLoad, userId]);

  const imageSource = internal
    ? loaded?.source === src && loaded?.userId === userId
      ? loaded.url
      : undefined
    : src;

  return (
    <img
      {...props}
      ref={ref}
      src={imageSource || undefined}
      loading={loading}
    />
  );
}

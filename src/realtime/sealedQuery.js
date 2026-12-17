import { useUserStore } from '../store/useUserStore';

// Jonli (realtime) obuna uchun server'dan "sealed query" oladi.
// Sessiya tugagan bo'lsa (401), @neon/realtime-react refreshQuery'ni har 1–2 soniyada qayta chaqiradi
// va har safar Netlify funksiyasi ishga tushadi. Shuning uchun 401 kelganda o'quvchini tizimdan chiqaramiz:
// App kirish sahifasini ko'rsatadi, obunalar unmount bo'ladi va qayta urinishlar to'xtaydi.
export async function fetchSealedQuery(url) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401) {
    const { isAuthenticated, setUnauthenticated } = useUserStore.getState();
    if (isAuthenticated) setUnauthenticated('errSessionExpired');
    throw new Error('unauthenticated');
  }
  if (!response.ok) throw new Error(payload.error || `http_${response.status}`);
  if (!payload.sealedQuery) throw new Error('sealed_query_missing');
  return payload.sealedQuery;
}

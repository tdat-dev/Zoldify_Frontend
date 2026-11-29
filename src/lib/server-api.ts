import { cache } from 'react';
import { API_URL } from './config';
import { BANDS } from '@/components/home/bands';

/**
 * Gọi API từ phía server để trang có nội dung ngay trong HTML cho Google.
 *
 * MỌI lượt gọi ở đây đi từ IP của VPS, nên dùng chung một xô giới hạn tốc độ của
 * API (10/giây, 50/10 giây, 300/phút). Hai lớp giữ cho việc đó không thành sự cố:
 *
 *  - `revalidate`: cùng một URL trong một phút chỉ gọi API một lần.
 *  - `error` không làm hỏng trang: 429, 5xx hay quá hạn thì trang vẫn render, và
 *    component client tự tải dữ liệu từ trình duyệt như trước đây. Chỉ 404 thật
 *    của API mới được coi là "không tồn tại".
 */
export type ApiResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'not_found' }
  | { status: 'error' };

const TIMEOUT_MS = 3000;

/**
 * Đi thẳng tới API trong mạng Docker khi có API_INTERNAL_ORIGIN. VPS ra Internet
 * qua WARP: gọi URL công khai mất 3,5 đến 4,4 giây, vượt TIMEOUT_MS, còn trong
 * mạng nội bộ chỉ vài mili giây. Đọc lúc chạy nên không nhúng vào bản build.
 */
const SERVER_API_URL = process.env.API_INTERNAL_ORIGIN
  ? `${process.env.API_INTERNAL_ORIGIN}/api/v1`
  : API_URL;

async function apiGet<T>(
  path: string,
  revalidate = 60,
  notFoundStatuses = [404],
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (notFoundStatuses.includes(res.status)) return { status: 'not_found' };
    if (!res.ok) return { status: 'error' };
    const json = await res.json();
    return { status: 'ok', data: (json?.data ?? json) as T };
  } catch {
    return { status: 'error' };
  }
}

// Bộ nhớ tạm ngắn (5s) kèm gộp lượt gọi song song cho danh sách sản phẩm theo
// danh mục: tránh Next Data Cache trả bản cũ (stale-while-revalidate) chứa hàng
// vừa bán hết, nhưng vẫn gộp 100 request đồng thời thành 1 lượt gọi API.
const FRESH_TTL_MS = 5_000;
const freshCache = new Map<string, { value: ApiResult<any>; until: number }>();
const freshInflight = new Map<string, Promise<ApiResult<any>>>();

async function apiGetFresh<T>(
  path: string,
  notFoundStatuses = [404],
): Promise<ApiResult<T>> {
  const now = Date.now();
  const hit = freshCache.get(path);
  if (hit && hit.until > now) return hit.value as ApiResult<T>;

  const pending = freshInflight.get(path);
  if (pending) return pending as Promise<ApiResult<T>>;

  const req = (async (): Promise<ApiResult<T>> => {
    try {
      const res = await fetch(`${SERVER_API_URL}${path}`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (notFoundStatuses.includes(res.status)) return { status: 'not_found' };
      if (!res.ok) return { status: 'error' };
      const json = await res.json();
      const result: ApiResult<T> = { status: 'ok', data: (json?.data ?? json) as T };
      freshCache.set(path, { value: result, until: Date.now() + FRESH_TTL_MS });
      return result;
    } catch {
      return { status: 'error' };
    } finally {
      freshInflight.delete(path);
    }
  })();

  freshInflight.set(path, req);
  return req;
}

export type Page<T = any> = { result: T[]; meta: any };

// cache(): generateMetadata và trang cùng gọi một hàm trong một lượt render.
// fetch có `signal` thì React không tự gộp, nên phải gộp ở đây.
export const getProduct = cache((id: number) => apiGet<any>(`/products/${id}`));

export const getPublicSettings = cache(() =>
  apiGet<Record<string, string>>('/settings/public', 30),
);

export const getCategoryBySlug = cache((slug: string) =>
  apiGet<any>(`/categories/slug/${encodeURIComponent(slug)}`, 30),
);

/**
 * Route gốc hứng mọi đường dẫn lạ, kể cả bot dò `/wp-admin`. Hỏi API từng đường
 * dẫn thì bot tiêu hết xô 10 lượt/giây của cả VPS và trang thật bị 429, nên đối
 * chiếu với danh sách đã cache trước. API lỗi thì dùng danh sách đọc được gần nhất:
 * Next không cache phản hồi lỗi, nên coi là có thì đúng lúc API 429 bot lại gọi tiếp
 * và trang rác trả 200. Chỉ khi chưa đọc được lần nào mới để trang tự xử lý.
 */
let lastCategorySlugs: Set<string> | null = null;

export const isKnownCategory = cache(async (slug: string) => {
  const list = await apiGet<Page>('/categories?pageSize=100', 30);
  if (list.status === 'ok') {
    lastCategorySlugs = new Set(list.data.result.map((c) => c.slug));
  }
  return lastCategorySlugs ? lastCategorySlugs.has(slug) : true;
});

export const getCategoryProducts = cache((categoryId: number) =>
  apiGetFresh<Page>(`/products?current=1&pageSize=24&sort=newest&category_id=${categoryId}`),
);

// API trả 400 chứ không phải 404 khi không có shop.
export const getShop = cache((sellerId: number) =>
  apiGet<any>(`/shop/${sellerId}`, 60, [400, 404]),
);

export const getShopProducts = cache((sellerId: number) =>
  apiGet<Page>(`/shop/${sellerId}/products`),
);

export const getLandingFacets = cache((slug: string) =>
  apiGet<any>(`/landing/${encodeURIComponent(slug)}`, 300),
);

export const getLandingPage = cache((slug: string, facet: string) =>
  apiGet<any>(
    `/landing/${encodeURIComponent(slug)}/${encodeURIComponent(facet)}`,
    300,
  ),
);

/** Dữ liệu trang chủ. Phần nào lỗi thì để null, client tự tải phần đó. */
export async function getHomeData() {
  const [categories, newest, ...bands] = await Promise.all([
    apiGet<Page>('/categories?pageSize=100', 30),
    apiGet<Page>('/products?current=1&pageSize=24&sort=newest'),
    ...BANDS.map((b) =>
      apiGet<Page>(`/products?current=1&pageSize=4&sort=newest&${b.qs}`),
    ),
  ]);

  return {
    categories: categories.status === 'ok' ? categories.data.result : null,
    newest: newest.status === 'ok' ? newest.data : null,
    bands: bands.every((b) => b.status === 'ok')
      ? Object.fromEntries(
          BANDS.map((b, i) => {
            const r = bands[i];
            return [b.key, r.status === 'ok' ? r.data.result : []];
          }),
        )
      : null,
  };
}

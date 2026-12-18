export interface LinkItem {
  id: string;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clicks: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface StatsData {
  totalLinks: number;
  totalClicks: number;
  activeLinks: number;
  expiredLinks: number;
}

export interface CreateLinkPayload {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string;
}

interface RawLinkItem {
  id?: string;
  _id?: string;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clicks?: number;
  expiresAt?: string | null;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const normalizeLink = (raw: RawLinkItem): LinkItem => ({
  id: String(raw.id ?? raw._id ?? ''),
  originalUrl: raw.originalUrl,
  shortCode: raw.shortCode,
  shortUrl: raw.shortUrl,
  clicks: raw.clicks ?? 0,
  expiresAt: raw.expiresAt ?? null,
  createdAt: raw.createdAt,
});

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });
  } catch {
    throw new Error('Backend is not reachable. Start the backend server and try again.');
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  if (!response.ok || body?.success === false) {
    throw new Error(body?.message || `Request failed with status ${response.status}`);
  }

  return body as T;
}

export async function createLink(payload: CreateLinkPayload): Promise<LinkItem> {
  const response = await requestJson<ApiResponse<RawLinkItem>>('/api/shorten', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!response.data) {
    throw new Error('Unexpected response from server');
  }

  return normalizeLink(response.data);
}

export async function getLinks(): Promise<LinkItem[]> {
  const response = await requestJson<ApiResponse<RawLinkItem[]>>('/api/links');
  return (response.data ?? []).map(normalizeLink);
}

export async function getStats(): Promise<StatsData> {
  const response = await requestJson<ApiResponse<StatsData>>('/api/stats');
  return (
    response.data ?? {
      totalLinks: 0,
      totalClicks: 0,
      activeLinks: 0,
      expiredLinks: 0,
    }
  );
}

export async function deleteLink(id: string): Promise<void> {
  await requestJson<ApiResponse<null>>(`/api/links/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/**
 * Safe JSON fetch utility with robust error extraction.
 * Prevents "Unexpected end of JSON input" errors when endpoints return empty bodies or non-JSON errors.
 */
export async function apiFetch<T = any>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, options);

  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();

  let data: any = null;
  if (text && (contentType.includes('application/json') || text.trim().startsWith('{') || text.trim().startsWith('['))) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const errorMsg =
      data?.error ||
      data?.message ||
      (text && text.length < 200 ? text : `Request to ${url} failed with status ${res.status} (${res.statusText})`);
    throw new Error(errorMsg);
  }

  if (data === null && text.trim()) {
    throw new Error(`Invalid JSON response from ${url}: ${text.slice(0, 100)}`);
  }

  return (data || {}) as T;
}

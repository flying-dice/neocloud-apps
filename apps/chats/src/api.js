// The backend's API, beside the page (app/main.luau). Writes carry the header that cross-site forms can't send.
export async function api(path, { method = 'GET', body, write } = {}) {
  const headers = new Headers();
  if (method !== 'GET') headers.set('X-Agents-Request', write ?? 'chat');
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(new URL('api/' + path, document.baseURI), {
    method, headers, cache: 'no-store', redirect: 'error', body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The request failed.'), { status: response.status });
  return data;
}

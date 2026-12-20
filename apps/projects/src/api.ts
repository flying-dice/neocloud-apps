// The backend's routes (app/main.luau), as typed functions.
import type { Issue, Page, Project, Workspace } from './types.ts';

/** A failed request: the backend's sentence, with the HTTP status (0: the node didn't answer at all). */
export type ApiError = Error & { status: number };

/** What the person is told when the node didn't answer (a network failure or a 5xx), in one sentence. */
export const NO_ANSWER = 'The node didn’t answer. Check your connection, then try again.';

async function api<T>(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL('api/' + path, document.baseURI), {
      method, cache: 'no-store', redirect: 'error',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error(NO_ANSWER), { status: 0 }) as ApiError;
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // A refusal is the backend's own sentence; anything worse is the node not answering.
    const message = response.status < 500 && data?.error ? data.error : NO_ANSWER;
    throw Object.assign(new Error(message), { status: response.status }) as ApiError;
  }
  return data as T;
}

export const getWorkspace = () => api<Workspace>('workspace');
export const createProject = (name: string, key: string) => api<Project>('projects', 'POST', { name, key });
export const deleteProject = (id: number) => api<void>(`projects/${id}`, 'DELETE');
export const createIssue = (project: number, title: string) => api<Issue>(`projects/${project}/issues`, 'POST', { title });
/** The backend takes the whole issue (its title, description, type, priority and status) and stamps the time only when
 *  something changed. */
export const saveIssue = (issue: Issue) => api<Issue>(`issues/${issue.id}`, 'PATCH',
  { title: issue.title, description: issue.description, type: issue.type, priority: issue.priority, status: issue.status });
export const deleteIssue = (id: number) => api<void>(`issues/${id}`, 'DELETE');
export const createPage = (project: number, parent: number | null, title: string, body: string) =>
  api<Page>(`projects/${project}/pages`, 'POST', { title, body, parent_id: parent ?? 0 });
/** Saves a page over the revision the person last saw; a 409 means someone changed it since. */
export const savePage = (id: number, title: string, body: string, revision: number) =>
  api<Page>(`pages/${id}`, 'PATCH', { title, body, revision });
/** Deletes a page and every page under it. */
export const deletePage = (id: number) => api<void>(`pages/${id}`, 'DELETE');

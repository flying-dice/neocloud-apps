// The backend's routes (app/main.luau), beside the page, as typed functions.
import type { Board, Colour } from './todos.ts';

/** A failed request: the node's sentence, and its HTTP status (0 when the node didn't answer). */
export type ApiError = Error & { status: number };

async function call<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL('api/' + path, document.baseURI), {
      method, cache: 'no-store', redirect: 'error',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error('The node didn’t answer.'), { status: 0 }) as ApiError;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data?.error || 'The node didn’t answer.'), { status: response.status }) as ApiError;
  return data as T;
}

export interface TodoFields { title: string; notes: string; due: string; flagged: boolean }

export const board = () => call<Board>('board');
export const addTodo = (list: number, fields: TodoFields) => call<{ id: number }>('todos', 'POST', { list, ...fields });
export const updateTodo = (id: number, fields: TodoFields) => call<Board>(`todos/${id}`, 'PUT', fields);
export const complete = (id: number, done: boolean) => call<Board>(`todos/${id}/${done ? 'complete' : 'restore'}`, 'POST');
export const deleteTodo = (id: number) => call<{ undo: string }>(`todos/${id}`, 'DELETE');
export const undoDelete = (undo: string) => call<Board>('todos/undo', 'POST', { undo });
export const addList = (name: string, colour: Colour) => call<{ id: number }>('lists', 'POST', { name, colour });
export const changeList = (id: number, name: string, colour: Colour) => call<Board>(`lists/${id}`, 'PUT', { name, colour });
export const deleteList = (id: number) => call<Board>(`lists/${id}`, 'DELETE');

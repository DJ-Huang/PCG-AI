// editorSession.ts — Persist the last editor session across page refreshes.

import type { GraphJson } from './graphSchema';

const STORAGE_KEY = 'pcg-editor-session';

export interface EditorSessionData {
  graph: GraphJson;
  filename: string;
  nodeCounter: number;
}

// A node-free graph can still contain authored parameters or subgraphs.
export function persistEditorSession(data: EditorSessionData): 'save' | 'clear' | null {
  const { graph, filename } = data;
  if (!filename && !graph.nodes.length && !graph.edges.length &&
      !graph.parameters?.length && !graph.subgraphs?.length) {
    return clearEditorSession() ? null : 'clear';
  }
  return saveEditorSession(data) ? null : 'save';
}

export function loadEditorSession(): EditorSessionData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EditorSessionData>;
    if (!parsed.graph || typeof parsed.graph !== 'object') return null;
    return {
      graph: parsed.graph as GraphJson,
      filename: typeof parsed.filename === 'string' ? parsed.filename : '',
      nodeCounter: typeof parsed.nodeCounter === 'number' ? parsed.nodeCounter : 100,
    };
  } catch {
    return null;
  }
}

export function saveEditorSession(data: EditorSessionData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearEditorSession(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

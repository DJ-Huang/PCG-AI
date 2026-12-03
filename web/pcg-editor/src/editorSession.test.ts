import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearEditorSession, loadEditorSession, persistEditorSession, saveEditorSession } from './editorSession';
import type { EditorSessionData } from './editorSession';

const oldSession: EditorSessionData = {
  graph: { version: '1.0', nodes: [], edges: [] },
  filename: 'old.pcg',
  nodeCounter: 100,
};
const newSession = { ...oldSession, filename: 'new.pcg', nodeCounter: 105 };

function installStorage() {
  const values = new Map<string, string>();
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn((key: string) => { values.delete(key); }),
  };
  vi.stubGlobal('localStorage', storage);
  return storage;
}

afterEach(() => vi.unstubAllGlobals());

describe('browser editor recovery', () => {
  it('persists an unnamed graph with parameters but no nodes', () => {
    installStorage();
    const data: EditorSessionData = {
      ...oldSession, filename: '',
      graph: {
        ...oldSession.graph,
        parameters: [{
          id: 'probe', name: 'Width', type: 'number', default: 42, exposed: true,
          targetNode: '', targetProperty: '', hasRange: false, min: 0, max: 1,
        }],
      },
    };
    expect(persistEditorSession(data)).toBeNull();
    expect(loadEditorSession()).toEqual(data);
  });

  it('persists detached subgraph definitions in an unnamed graph', () => {
    installStorage();
    const data: EditorSessionData = {
      ...oldSession, filename: '',
      graph: {
        ...oldSession.graph, version: '2.0',
        subgraphs: [{ id: 'scope', name: 'Detached', inputs: [], outputs: [], nodes: [], edges: [] }],
      },
    };
    expect(persistEditorSession(data)).toBeNull();
    expect(loadEditorSession()).toEqual(data);
  });

  it('preserves a named empty graph and clears a truly empty untitled graph', () => {
    installStorage();
    expect(persistEditorSession(oldSession)).toBeNull();
    expect(loadEditorSession()).toEqual(oldSession);
    expect(persistEditorSession({ ...oldSession, filename: '' })).toBeNull();
    expect(loadEditorSession()).toBeNull();
  });

  it('reports a failed write and leaves the last good graph intact', () => {
    const storage = installStorage();
    expect(saveEditorSession(oldSession)).toBe(true);
    storage.setItem.mockImplementationOnce(() => { throw new DOMException('quota', 'QuotaExceededError'); });

    expect(saveEditorSession(newSession)).toBe(false);
    expect(loadEditorSession()).toEqual(oldSession);
    expect(saveEditorSession(newSession)).toBe(true);
    expect(loadEditorSession()).toEqual(newSession);
  });

  it('reports a failed clear without throwing', () => {
    const storage = installStorage();
    saveEditorSession(oldSession);
    storage.removeItem.mockImplementationOnce(() => { throw new DOMException('denied', 'SecurityError'); });

    expect(clearEditorSession()).toBe(false);
    expect(loadEditorSession()).toEqual(oldSession);
    expect(clearEditorSession()).toBe(true);
    expect(loadEditorSession()).toBeNull();
  });
});

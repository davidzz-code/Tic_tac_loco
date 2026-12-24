import { beforeEach } from 'vitest'

// Pure-logic tests run in Node: give modules that persist data an in-memory localStorage.
const store = new Map()
globalThis.window = globalThis.window ?? globalThis
globalThis.window.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
}

beforeEach(() => store.clear())

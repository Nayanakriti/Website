type Storage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

const browserStorage: Storage = {
  getItem: (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private browsing / quota errors: storage is best-effort only.
    }
  },
  removeItem: (key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {}
  },
};

export function readJson<T>(key: string, fallback: T, storage: Storage = browserStorage): T {
  try {
    const stored = storage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T, storage: Storage = browserStorage): void {
  storage.setItem(key, JSON.stringify(value));
}

export function removeJson(key: string, storage: Storage = browserStorage): void {
  storage.removeItem(key);
}

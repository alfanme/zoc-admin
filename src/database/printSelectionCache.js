const CACHE_VERSION = 1;
const PROJECT_ID = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default';
const CACHE_KEY = `zoc-admin:print-selection:v${CACHE_VERSION}:${PROJECT_ID}`;
const LEGACY_CACHE_KEY = `zoc-admin:terpilih:v1:${PROJECT_ID}`;

const removeLegacyCache = () => {
    try {
        localStorage.removeItem(LEGACY_CACHE_KEY);
    } catch {
        // Ignore storage errors while cleaning up legacy cache.
    }
};

const isValidCache = (data) =>
    data !== null
    && typeof data === 'object'
    && data.version === CACHE_VERSION
    && Array.isArray(data.items)
    && data.items.every(item => item !== null && typeof item === 'object' && typeof item.id === 'string');

export const readPrintSelectionCache = () => {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return isValidCache(parsed) ? parsed.items : null;
    } catch {
        return null;
    }
};

export const writePrintSelectionCache = (items) => {
    removeLegacyCache();
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ version: CACHE_VERSION, items }));
    } catch {
        // Private browsing or storage quota exceeded; degrade without caching.
    }
};

export const clearPrintSelectionCache = () => {
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch {
        // Ignore storage errors on logout.
    }
    removeLegacyCache();
};

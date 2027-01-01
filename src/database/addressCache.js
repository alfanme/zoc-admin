const CACHE_VERSION = 1;
const PROJECT_ID = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default';
const CACHE_KEY = `zoc-admin:addresses:v${CACHE_VERSION}:${PROJECT_ID}`;
const LEGACY_CACHE_KEY = `zoc-admin:alamat:v1:${PROJECT_ID}`;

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
    && data.items.every(item => item !== null && typeof item === 'object' && typeof item.id === 'string')
    && (data.fullSyncAt === undefined || Number.isFinite(data.fullSyncAt))
    && data.cursor !== null
    && typeof data.cursor === 'object'
    && Number.isFinite(data.cursor.seconds)
    && Number.isFinite(data.cursor.nanoseconds);

export const readAddressCache = () => {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return isValidCache(parsed) ? parsed : null;
    } catch {
        return null;
    }
};

export const writeAddressCache = (data) => {
    removeLegacyCache();
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
        // Private browsing or storage quota exceeded; degrade without caching.
    }
};

export const clearAddressCache = () => {
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch {
        // Ignore storage errors on logout.
    }
    removeLegacyCache();
};

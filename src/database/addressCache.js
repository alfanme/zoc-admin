const CACHE_KEY = `zoc-admin:alamat:v1:${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default'}`;

const isValidCache = (data) =>
    data !== null
    && typeof data === 'object'
    && data.version === 1
    && Array.isArray(data.items)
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
};

import { getDocsFromServer, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { readable } from 'svelte/store';

const LOADING = { loading: true, failed: false, offline: false, items: [] };
const ZERO_CURSOR = { seconds: 0, nanoseconds: 0 };
const DEFAULT_RESYNC_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

const toRecord = (doc) => {
    const { updatedAt, deletedAt, ...rest } = doc.data();
    return { ...rest, id: doc.id };
};

const toCursor = (ts) =>
    ts && Number.isFinite(ts.seconds) && Number.isFinite(ts.nanoseconds)
        ? { seconds: ts.seconds, nanoseconds: ts.nanoseconds }
        : null;

const isAfter = (a, b) =>
    a.seconds > b.seconds || (a.seconds === b.seconds && a.nanoseconds > b.nanoseconds);

const sameRecord = (a, b) => {
    if (!a || !b) return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    return keysA.length === keysB.length
        && keysA.every(key => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
};

const sortedItems = (byId) =>
    [...byId.values()].sort((a, b) => (b.key ?? 0) - (a.key ?? 0));

const isOfflineError = (error) =>
    error?.code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false);

// A store that seeds from the server once into a local cache, then listens only for
// documents whose updatedAt timestamp is at or after the latest confirmed cursor.
export const syncedList = ({
    collectionRef,
    readCache,
    writeCache,
    resyncIntervalMs = DEFAULT_RESYNC_INTERVAL_MS,
}) => readable(LOADING, set => {
    let cancelled = false;
    let stopDelta = () => {};
    let stopOnline = () => {};
    let retryTimer = null;
    let retryDelay = 3000;
    let byId = new Map();
    let cursor = ZERO_CURSOR;
    let fullSyncAt = 0;

    const stopRetry = () => {
        if (retryTimer !== null) {
            clearTimeout(retryTimer);
            retryTimer = null;
        }
        stopOnline();
    };

    const startDeltaListener = (fromCursor) => {
        stopDelta();
        const deltaQuery = query(
            collectionRef,
            where('updatedAt', '>=', new Timestamp(fromCursor.seconds, fromCursor.nanoseconds)),
        );
        stopDelta = onSnapshot(
            deltaQuery,
            // Ensure the server-confirmed (hasPendingWrites: false) snapshot always arrives.
            { includeMetadataChanges: true },
            snapshot => {
                if (cancelled) return;
                let changed = false;
                let cursorAdvanced = false;

                for (const doc of snapshot.docs) {
                    // Wait for server confirmation so rejected/rolled-back writes never pollute memory or cache.
                    if (doc.metadata?.hasPendingWrites) continue;
                    const data = doc.data();
                    if (data.deletedAt) {
                        if (byId.delete(doc.id)) changed = true;
                    } else {
                        const record = toRecord(doc);
                        if (!sameRecord(byId.get(doc.id), record)) {
                            byId.set(doc.id, record);
                            changed = true;
                        }
                    }

                    const docCursor = toCursor(data.updatedAt);
                    if (docCursor && isAfter(docCursor, cursor)) {
                        cursor = docCursor;
                        cursorAdvanced = true;
                    }
                }

                let items;
                if (changed) {
                    items = sortedItems(byId);
                    set({ loading: false, failed: false, offline: false, items });
                }
                if (changed || cursorAdvanced) {
                    writeCache({
                        version: 1,
                        cursor,
                        fullSyncAt,
                        items: items ?? sortedItems(byId),
                    });
                }
            },
            error => {
                console.error(error);
            },
        );
    };

    const seedFromServer = async ({ background }) => {
        try {
            const snapshot = await getDocsFromServer(collectionRef);
            if (cancelled) return;
            stopRetry();
            retryDelay = 3000;

            const nextById = new Map();
            let nextCursor = ZERO_CURSOR;
            for (const doc of snapshot.docs) {
                const data = doc.data();
                const docCursor = toCursor(data.updatedAt);
                if (docCursor && isAfter(docCursor, nextCursor)) {
                    nextCursor = docCursor;
                }
                if (!data.deletedAt) {
                    nextById.set(doc.id, toRecord(doc));
                }
            }

            byId = nextById;
            cursor = nextCursor;
            fullSyncAt = Date.now();
            const items = sortedItems(byId);
            writeCache({ version: 1, cursor, fullSyncAt, items });
            set({ loading: false, failed: false, offline: false, items });
            startDeltaListener(cursor);
        } catch (error) {
            if (cancelled) return;
            if (background) {
                console.error(error);
                startDeltaListener(cursor);
            } else if (isOfflineError(error)) {
                set({ loading: false, failed: false, offline: true, items: [] });
                stopRetry();
                const delay = retryDelay;
                retryDelay = Math.min(retryDelay * 2, 15000);
                retryTimer = setTimeout(() => {
                    stopRetry();
                    if (!cancelled) seedFromServer({ background: false });
                }, delay);
                if (typeof window !== 'undefined') {
                    const retry = () => {
                        stopRetry();
                        retryDelay = 3000;
                        if (!cancelled) seedFromServer({ background: false });
                    };
                    window.addEventListener('online', retry);
                    stopOnline = () => {
                        window.removeEventListener('online', retry);
                        stopOnline = () => {};
                    };
                }
            } else {
                console.error(error);
                set({ loading: false, failed: true, offline: false, items: [] });
            }
        }
    };

    const cached = readCache();
    if (cached) {
        for (const item of cached.items) {
            byId.set(item.id, item);
        }
        cursor = { seconds: cached.cursor.seconds, nanoseconds: cached.cursor.nanoseconds };
        fullSyncAt = cached.fullSyncAt ?? 0;
        set({ loading: false, failed: false, offline: false, items: sortedItems(byId) });

        if (resyncIntervalMs > 0 && fullSyncAt > 0 && Date.now() - fullSyncAt > resyncIntervalMs) {
            seedFromServer({ background: true });
        } else {
            startDeltaListener(cursor);
        }
    } else {
        seedFromServer({ background: false });
    }

    return () => {
        cancelled = true;
        stopDelta();
        stopRetry();
        set(LOADING);
    };
});

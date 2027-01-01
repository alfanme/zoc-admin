import { readable } from 'svelte/store';
import { onSnapshot } from 'firebase/firestore';

const LOADING = { loading: true, failed: false, offline: false, items: [] };

const defaultFromData = (data, id) => ({ ...data, id });

// A store holding the current results of a query as plain records.
// It listens only while something is subscribed, and forgets the data afterwards.
export const liveList = (query, { readCache, writeCache, fromData = defaultFromData } = {}) => readable(LOADING, set => {
    const cached = readCache?.();
    let hasSnapshot = false;
    let lastItems = cached ?? [];
    let lastOffline = false;
    let cacheDirty = false;

    if (cached) {
        set({ loading: false, failed: false, offline: false, items: lastItems });
    }

    const stop = onSnapshot(
        query,
        // Without this, Firestore does not say when an empty list turns out to be really empty.
        { includeMetadataChanges: true },
        snapshot => {
            const { fromCache = false, hasPendingWrites = false } = snapshot.metadata ?? {};
            // Without a connection, Firestore answers with an empty list from its own memory.
            const offline = snapshot.empty && fromCache;
            // Don't wipe warm-cached items with an unconfirmed empty cache snapshot.
            if (!hasSnapshot && offline && lastItems.length > 0) return;

            const changed = !hasSnapshot || !snapshot.docChanges || snapshot.docChanges().length > 0;
            const confirmed = !fromCache && !hasPendingWrites;

            if (changed) {
                lastItems = snapshot.docs.map(doc => fromData(doc.data(), doc.id));
                hasSnapshot = true;
                cacheDirty = true;
            }
            if (writeCache && confirmed && cacheDirty) {
                writeCache(lastItems);
                cacheDirty = false;
            }
            if (!changed && offline === lastOffline) return;
            lastOffline = offline;
            set({ loading: false, failed: false, offline, items: lastItems });
        },
        error => {
            console.error(error);
            set({ loading: false, failed: true, offline: false, items: [] });
        },
    );

    return () => {
        stop();
        set(LOADING);
    };
});

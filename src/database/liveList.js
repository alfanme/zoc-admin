import { readable } from 'svelte/store';
import { onSnapshot } from 'firebase/firestore';

const LOADING = { loading: true, failed: false, offline: false, items: [] };

// A store holding the current results of a query as plain records.
// It listens only while something is subscribed, and forgets the data afterwards.
export const liveList = (query) => readable(LOADING, set => {
    let initialized = false;
    let lastItems = [];
    let lastOffline = false;

    const stop = onSnapshot(
        query,
        // Without this, Firestore does not say when an empty list turns out to be really empty.
        { includeMetadataChanges: true },
        snapshot => {
            // Without a connection, Firestore answers with an empty list from its own memory.
            const offline = snapshot.empty && snapshot.metadata.fromCache;
            const changed = !initialized || !snapshot.docChanges || snapshot.docChanges().length > 0;
            if (!changed && offline === lastOffline) return;
            if (changed) {
                lastItems = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
                initialized = true;
            }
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

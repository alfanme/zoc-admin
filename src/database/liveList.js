import { readable } from 'svelte/store';
import { onSnapshot } from 'firebase/firestore';

const LOADING = { loading: true, failed: false, items: [] };

// A store holding the current results of a query as plain records.
// It listens only while something is subscribed, and forgets the data afterwards.
export const liveList = (query) => readable(LOADING, set => {
    const stop = onSnapshot(
        query,
        snapshot => set({
            loading: false,
            failed: false,
            items: snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })),
        }),
        error => {
            console.error(error);
            set({ loading: false, failed: true, items: [] });
        },
    );

    return () => {
        stop();
        set(LOADING);
    };
});

import { createStore, useStore } from '@/lib/store';

// The chapter whose lessons show on the landing page. Opening a lesson sets it, so that the way back leads to the same list.
const store = createStore<string | null>(null);

export const setOpenChapter = store.set;
export const useOpenChapter = () => useStore(store, null);

import { useSyncExternalStore } from "react";

import { DEFAULT_CARD_SORT, parseCardSort, type SortState } from "./list-view";

const KEY = "finish-em:card-sort";
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: SortState } | null = null;

function read(): SortState {
	let raw: string | null = null;
	try {
		raw = localStorage.getItem(KEY);
	} catch {}
	// useSyncExternalStore needs a stable object while storage is unchanged.
	if (cached?.raw !== raw) cached = { raw, value: parseCardSort(raw) };
	return cached.value;
}

export function setCardSort(sort: SortState) {
	try {
		localStorage.setItem(KEY, JSON.stringify(sort));
	} catch {}
	for (const l of listeners) l();
}

/** One card-view sort shared by every view, remembered per device. */
export function useCardSort(): SortState {
	return useSyncExternalStore(
		(cb) => {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		read,
		() => DEFAULT_CARD_SORT,
	);
}

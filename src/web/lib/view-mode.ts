import { useSyncExternalStore } from "react";

import { parseViewMode, type ViewMode } from "./list-view";

const KEY = "finish-em:view-mode";
const listeners = new Set<() => void>();

function read(): ViewMode {
	try {
		return parseViewMode(localStorage.getItem(KEY));
	} catch {
		return "cards";
	}
}

export function setViewMode(mode: ViewMode) {
	try {
		localStorage.setItem(KEY, mode);
	} catch {}
	for (const l of listeners) l();
}

/** One cards/list choice shared by every view, remembered per device. */
export function useViewMode(): ViewMode {
	return useSyncExternalStore(
		(cb) => {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		read,
		() => "cards",
	);
}

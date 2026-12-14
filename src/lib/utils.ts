import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The custom type-ramp sizes in styles.css (@theme --text-*) are unknown to
// tailwind-merge, which would otherwise read them as text colours and drop
// them when a colour class such as text-muted follows.
const twMerge = extendTailwindMerge({
	extend: {
		theme: { text: ["micro", "heading", "lead", "field", "page"] },
	},
});

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

import { cn } from "../lib/cn";

/** A desktop-only shortcut hint. Touch devices have no hotkeys, so it hides below md. */
export function Kbd({
	children,
	className,
}: {
	children: string;
	className?: string;
}) {
	return (
		<kbd
			aria-hidden
			className={cn(
				"hidden min-w-5 items-center justify-center rounded border border-border px-1 font-sans text-xs leading-4 text-muted md:inline-flex",
				className,
			)}
		>
			{children}
		</kbd>
	);
}

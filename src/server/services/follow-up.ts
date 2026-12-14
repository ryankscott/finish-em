import { zonedToUtc } from "@/lib/zoned";

export const FOLLOW_UP_HOUR = 9;

/** 9am on the follow-up day in Ryan's timezone, as the reminder instant. */
export function followUpRemindAt(followUpAt: string, timeZone: string): string {
	const [year, month, day] = followUpAt.slice(0, 10).split("-").map(Number);
	return zonedToUtc(
		{ year, month, day, hour: FOLLOW_UP_HOUR },
		timeZone,
	).toISOString();
}

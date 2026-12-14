import { nowIso } from "@/lib/datetime";
import type { Db } from "@/server/db/types";
import { mapCheckinRow, mapPersonRow } from "@/server/repos/mappers";
import type { CheckinKind, Person, TaskCheckin } from "@/server/types";

export async function listPeople(db: Db): Promise<Person[]> {
	const rows = await db
		.prepare("SELECT * FROM people ORDER BY name COLLATE NOCASE")
		.all<Record<string, unknown>>();
	return rows.map(mapPersonRow);
}

export async function getPerson(db: Db, id: number): Promise<Person | null> {
	const row = await db
		.prepare("SELECT * FROM people WHERE id = ?")
		.get<Record<string, unknown>>(id);
	return row ? mapPersonRow(row) : null;
}

/**
 * Returns the existing person when the name is already known (case-blind),
 * so "type a name" in the delegate dialog never makes a duplicate.
 */
export async function createPerson(
	db: Db,
	input: { name: string; handle?: string | null },
): Promise<Person> {
	const name = input.name.trim();
	const existing = await db
		.prepare("SELECT * FROM people WHERE name = ? COLLATE NOCASE")
		.get<Record<string, unknown>>(name);
	if (existing) return mapPersonRow(existing);

	const now = nowIso();
	const row = await db
		.prepare(
			`INSERT INTO people (uuid, name, handle, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?) RETURNING *`,
		)
		.get<Record<string, unknown>>(
			crypto.randomUUID(),
			name,
			input.handle?.trim() || null,
			now,
			now,
		);
	return mapPersonRow(row as Record<string, unknown>);
}

export async function updatePerson(
	db: Db,
	id: number,
	patch: { name?: string; handle?: string | null },
): Promise<Person | null> {
	const existing = await getPerson(db, id);
	if (!existing) return null;
	const row = await db
		.prepare(
			"UPDATE people SET name = ?, handle = ?, updated_at = ? WHERE id = ? RETURNING *",
		)
		.get<Record<string, unknown>>(
			patch.name?.trim() || existing.name,
			patch.handle === undefined
				? existing.handle
				: patch.handle?.trim() || null,
			nowIso(),
			id,
		);
	return row ? mapPersonRow(row) : null;
}

/** Tasks keep their history; their delegate_person_id becomes NULL. */
export async function deletePerson(db: Db, id: number): Promise<void> {
	await db.batch([
		{
			sql: "UPDATE tasks SET delegate_person_id = NULL WHERE delegate_person_id = ?",
			params: [id],
		},
		{ sql: "DELETE FROM people WHERE id = ?", params: [id] },
	]);
}

export async function listCheckins(
	db: Db,
	taskId: number,
): Promise<TaskCheckin[]> {
	const rows = await db
		.prepare(
			"SELECT * FROM task_checkins WHERE task_id = ? ORDER BY created_at, id",
		)
		.all<Record<string, unknown>>(taskId);
	return rows.map(mapCheckinRow);
}

export async function addCheckin(
	db: Db,
	taskId: number,
	kind: CheckinKind,
	note: string,
): Promise<TaskCheckin> {
	const row = await db
		.prepare(
			`INSERT INTO task_checkins (uuid, task_id, kind, note, created_at)
			 VALUES (?, ?, ?, ?, ?) RETURNING *`,
		)
		.get<Record<string, unknown>>(
			crypto.randomUUID(),
			taskId,
			kind,
			note.trim(),
			nowIso(),
		);
	return mapCheckinRow(row as Record<string, unknown>);
}

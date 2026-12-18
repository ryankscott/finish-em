import { nowIso } from "@/lib/datetime";
import type { Db } from "@/server/db/types";
import type {
	ListColumn,
	ListColumnType,
	TaskFieldValue,
} from "@/server/types";

function parseOptions(raw: unknown): string[] {
	try {
		const parsed = JSON.parse(String(raw ?? "[]"));
		return Array.isArray(parsed) ? parsed.map(String) : [];
	} catch {
		return [];
	}
}

export function mapListColumnRow(row: Record<string, unknown>): ListColumn {
	return {
		id: Number(row.id),
		name: String(row.name),
		type: String(row.type) as ListColumnType,
		options: parseOptions(row.options),
		position: Number(row.position),
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at),
	};
}

export async function listColumns(db: Db): Promise<ListColumn[]> {
	const rows = await db
		.prepare("SELECT * FROM list_columns ORDER BY position, id")
		.all<Record<string, unknown>>();
	return rows.map(mapListColumnRow);
}

export async function getColumn(
	db: Db,
	id: number,
): Promise<ListColumn | null> {
	const row = await db
		.prepare("SELECT * FROM list_columns WHERE id = ?")
		.get<Record<string, unknown>>(id);
	return row ? mapListColumnRow(row) : null;
}

export async function createColumn(
	db: Db,
	input: { name: string; type: ListColumnType; options?: string[] },
): Promise<ListColumn> {
	const now = nowIso();
	const max = await db
		.prepare("SELECT COALESCE(MAX(position), -1) AS p FROM list_columns")
		.get<{ p: number }>();
	const row = await db
		.prepare(
			`INSERT INTO list_columns (uuid, name, type, options, position, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
		)
		.get<Record<string, unknown>>(
			crypto.randomUUID(),
			input.name.trim(),
			input.type,
			JSON.stringify(cleanOptions(input.options)),
			Number(max?.p ?? -1) + 1,
			now,
			now,
		);
	return mapListColumnRow(row as Record<string, unknown>);
}

function cleanOptions(options: string[] | undefined): string[] {
	return [...new Set((options ?? []).map((o) => o.trim()).filter(Boolean))];
}

export async function updateColumn(
	db: Db,
	id: number,
	patch: { name?: string; options?: string[] },
): Promise<ListColumn | null> {
	const existing = await getColumn(db, id);
	if (!existing) return null;
	const row = await db
		.prepare(
			"UPDATE list_columns SET name = ?, options = ?, updated_at = ? WHERE id = ? RETURNING *",
		)
		.get<Record<string, unknown>>(
			patch.name?.trim() || existing.name,
			JSON.stringify(
				patch.options ? cleanOptions(patch.options) : existing.options,
			),
			nowIso(),
			id,
		);
	return row ? mapListColumnRow(row) : null;
}

export async function deleteColumn(db: Db, id: number): Promise<void> {
	await db.batch([
		{ sql: "DELETE FROM task_field_values WHERE column_id = ?", params: [id] },
		{ sql: "DELETE FROM list_columns WHERE id = ?", params: [id] },
	]);
}

export async function listFieldValues(db: Db): Promise<TaskFieldValue[]> {
	const rows = await db
		.prepare(
			`SELECT v.task_id, v.column_id, v.value FROM task_field_values v
			 JOIN tasks t ON t.id = v.task_id WHERE t.deleted_at IS NULL`,
		)
		.all<Record<string, unknown>>();
	return rows.map((r) => ({
		taskId: Number(r.task_id),
		columnId: Number(r.column_id),
		value: String(r.value),
	}));
}

/** An empty value clears the field, so "no value" is one state, not two. */
export async function setFieldValues(
	db: Db,
	input: { taskIds: number[]; columnId: number; value: string },
): Promise<void> {
	const now = nowIso();
	const ops = input.taskIds.map((taskId) =>
		input.value === ""
			? {
					sql: "DELETE FROM task_field_values WHERE task_id = ? AND column_id = ?",
					params: [taskId, input.columnId],
				}
			: {
					sql: `INSERT INTO task_field_values (task_id, column_id, value, updated_at)
						VALUES (?, ?, ?, ?)
						ON CONFLICT(task_id, column_id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
					params: [taskId, input.columnId, input.value, now],
				},
	);
	if (ops.length) await db.batch(ops);
}

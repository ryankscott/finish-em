import type { DelegateAgent } from "../server/types";

export const DELEGATE_AGENT_LABELS: Record<DelegateAgent, string> = {
	"claude-code": "Claude Code",
	claude: "Claude",
	chatgpt: "ChatGPT",
	codex: "Codex",
};

/** Notes with an agent's result appended under a heading, old notes kept. */
export function appendResult(
	notes: string,
	agent: DelegateAgent,
	result: string,
): string {
	const body = result.trim();
	if (!body) return notes;
	const heading = `Result from ${DELEGATE_AGENT_LABELS[agent]}:`;
	return notes.trim()
		? `${notes.trimEnd()}\n\n${heading}\n${body}`
		: `${heading}\n${body}`;
}

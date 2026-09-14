/**
 * Concise server-side logging for the AI layer.
 *
 * Never logs credentials, prompt bodies or raw user text — only the routing
 * facts needed to tell a provider failure from a fallback.
 */
export interface AiLogEntry {
  route: "questions" | "generate";
  outcome: "ok" | "fallback" | "rejected";
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
  /** Failure classification when the provider did not answer usefully. */
  code?: string;
  status?: number;
  /** How many questions were planned / how long the prompt turned out. */
  detail?: string;
}

export function logAi(entry: AiLogEntry): void {
  const parts = [
    `route=${entry.route}`,
    `outcome=${entry.outcome}`,
    `provider=${entry.provider || "none"}`,
    `model=${entry.model || "none"}`,
    `latency=${entry.latencyMs}ms`,
    `fallback=${entry.fallbackUsed}`,
  ];
  if (entry.code) parts.push(`code=${entry.code}`);
  if (entry.status) parts.push(`status=${entry.status}`);
  if (entry.detail) parts.push(`detail=${entry.detail}`);

  console.info(`[promptly:ai] ${parts.join(" ")}`);
}

/**
 * Hard input limits for the public AI routes.
 *
 * These exist so a single request can never turn into a large model bill or a
 * memory problem. They are intentionally generous for real users and small
 * enough that abuse is bounded.
 */
export const REQUEST_LIMITS = {
  /** The step 1 textarea allows 1000; the API accepts a little more. */
  ideaCharacters: 4000,
  targetModelCharacters: 80,
  languageCharacters: 40,
  /** Body ceiling, checked before parsing JSON. */
  bodyBytes: 256 * 1024,
  questions: 5,
  answers: 12,
  answerCharacters: 2000,
  /** Total characters across every answer. */
  answersCharacters: 8000,
} as const;

export type LimitName = keyof typeof REQUEST_LIMITS;

export class RequestLimitError extends Error {
  readonly limit: LimitName;

  constructor(limit: LimitName, message: string) {
    super(message);
    this.name = "RequestLimitError";
    this.limit = limit;
  }
}

export function assertWithinLimit(
  limit: LimitName,
  actual: number,
): void {
  if (actual > REQUEST_LIMITS[limit]) {
    throw new RequestLimitError(
      limit,
      `Value exceeds the ${limit} limit of ${REQUEST_LIMITS[limit]}`,
    );
  }
}

/*
 * TODO(rate-limit): add a per-IP limiter before this ships publicly.
 *
 * The route handlers already funnel every request through this module, so the
 * seam is in one place:
 *
 *   const bucket = await rateLimiter.consume(clientKey(request), {
 *     route: "questions",
 *     limit: 20,
 *     windowMs: 60_000,
 *   });
 *   if (!bucket.allowed) {
 *     return NextResponse.json(
 *       { error: "rate_limited" },
 *       { status: 429, headers: { "retry-after": String(bucket.retryAfterSeconds) } },
 *     );
 *   }
 *
 * A single-process in-memory bucket is fine for one instance; a shared store
 * (Redis or the platform's KV) is needed once there is more than one.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

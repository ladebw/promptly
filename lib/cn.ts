/**
 * Tiny class-name joiner. Kept local so the project needs no `clsx`/`tailwind-merge`.
 */
export function cn(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}

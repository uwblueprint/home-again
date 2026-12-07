/**
 * Allow only same-origin relative paths for post-auth redirects.
 * Blocks absolute URLs, protocol-relative URLs, and other open-redirect tricks.
 */
export function getSafeNextPath(
  next: string | null | undefined,
  fallback = "/set-password"
): string {
  if (!next) return fallback;

  const trimmed = next.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("://")) return fallback;
  if (trimmed.includes("\\")) return fallback;

  return trimmed;
}

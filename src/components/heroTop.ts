/**
 * Pages whose top edge is the blue hero gradient. The navbar there drops its glass pills at the top, so the logo
 * and Sign in sit straight on the gradient. `/modes/*` stands for every mode page.
 * (Kept in its own file so Navbar and PageShell can both use it without importing each other.)
 */
export const HERO_TOP_PATHS = ["/", "/download", "/about", "/privacy", "/terms", "/contact", "/account", "/modes/*"] as const;

export function isHeroTopPath(pathname: string): boolean {
  return HERO_TOP_PATHS.some((p) => (p.endsWith("/*") ? pathname.startsWith(p.slice(0, -1)) : pathname === p));
}

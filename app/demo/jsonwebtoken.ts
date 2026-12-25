/**
 * Browser demo stand-in for jsonwebtoken. The demo has no server: every account and record lives
 * only in the visitor's own browser, so there is nothing to protect with a signature. The token is
 * plain base64 JSON. Never use this outside the demo build.
 */
const enc = (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec = (s: string) => JSON.parse(decodeURIComponent(escape(atob(s))));

export function sign(payload: Record<string, unknown>): string {
  return `demo.${enc(payload)}`;
}
export function verify(token: string): Record<string, unknown> {
  if (!token.startsWith('demo.')) throw new Error('invalid token');
  return dec(token.slice(5));
}
export default { sign, verify };

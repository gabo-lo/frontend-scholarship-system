/**
 * Generates an identifier for records created by the mock services.
 * Falls back to a timestamp-based value when `crypto.randomUUID` is not
 * available (for example, when the app is served over plain HTTP on a LAN IP).
 */
export function createMockId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mock-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

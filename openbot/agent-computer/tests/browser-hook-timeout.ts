/**
 * The time a `beforeAll`, `afterAll` or `afterEach` that starts or stops a real browser (or loads the
 * computer's server) may take. Bun's default is 5 s, and CI runs these files eight at once on two CPUs,
 * where a Chromium launch alone can pass it (main went red on 18 December 2026). Pass it as the hook's
 * last argument: `beforeAll(async () => { ... }, BROWSER_HOOK_TIMEOUT_MS);`.
 */
export const BROWSER_HOOK_TIMEOUT_MS = 120_000;

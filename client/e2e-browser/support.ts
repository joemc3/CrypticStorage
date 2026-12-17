import { test as base, expect, type Page, type Route, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIXTURE_LINK_KEY_SEED, FIXTURE_PASSWORD } from './fixture-constants.ts';

/**
 * What routes.spec.ts and ideas.spec.ts share: the mocked API (fixtures/vault.json, made by make-fixture.mts),
 * the console and overflow checks, and the saved session. Every API request is mocked, so no server runs.
 */

const here = dirname(fileURLToPath(import.meta.url));
export const fx = JSON.parse(readFileSync(join(here, 'fixtures', 'vault.json'), 'utf8'));
export const shotsDir = join(here, 'screenshots');

if (fx.passwordSha256 !== createHash('sha256').update(FIXTURE_PASSWORD).digest('hex')) {
  throw new Error('fixtures/vault.json does not match fixture-constants.ts. Re-run: node e2e-browser/make-fixture.mts');
}
export const linkFragment = createHash('sha256').update(FIXTURE_LINK_KEY_SEED).digest().toString('base64url');

// ---------------------------------------------------------------------------
// Console and overflow checks
// ---------------------------------------------------------------------------

interface Watch {
  /** Allow the "Failed to load resource" line for a request the test deliberately fails. */
  allowFailure(urlPart: string): void;
}

export const test = base.extend<{ watch: Watch }>({
  watch: async ({ page }, use) => {
    const problems: string[] = [];
    const allowed: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const url = msg.location().url ?? '';
      if (msg.text().startsWith('Failed to load resource') && allowed.some((a) => url.includes(a))) return;
      problems.push(`console: ${msg.text()} ${url}`);
    });
    page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
    await use({ allowFailure: (part) => allowed.push(part) });
    expect(problems, 'console errors').toEqual([]);
  },
});

export function names(info: TestInfo) {
  const { width, scheme } = info.project.metadata as { width: number; scheme: string };
  return { width, scheme };
}

/** Screenshot the whole page and assert it does not scroll sideways. */
export async function shot(page: Page, info: TestInfo, route: string) {
  // Let page fades, sheet slides and font swaps finish, so the picture shows the settled screen.
  await page.evaluate(() => document.fonts.ready).catch(() => undefined);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  await page.waitForTimeout(350);
  const { width, scheme } = names(info);
  const overflow = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  mkdirSync(shotsDir, { recursive: true });
  await page.screenshot({ path: join(shotsDir, `${route}-${width}-${scheme}.png`), fullPage: true });
  expect(overflow.scroll, `${route}: page is wider than the window`).toBeLessThanOrEqual(overflow.inner);
}

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

export const ok = (data: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
export const fail = (status: number, message: string) => ({ status, contentType: 'application/json', body: JSON.stringify({ success: false, message }) });

export const witnessUser = (id: string, email: string, fp: string) => ({ id, email, displayName: null, publicKey: 'fixture', fingerprint: fp.repeat(64 / fp.length) });
export const witnessSet = {
  threshold: 2,
  minN: 2,
  maxN: 7,
  witnesses: [
    { id: 'w1', status: 'accepted', invitedAt: '2026-09-04T00:00:00.000Z', respondedAt: '2026-09-04T00:00:00.000Z', user: witnessUser('u-w1', 'priya.n@outlook.com', '91c27f3a') },
    { id: 'w2', status: 'accepted', invitedAt: '2026-09-05T00:00:00.000Z', respondedAt: '2026-09-05T00:00:00.000Z', user: witnessUser('u-w2', 'tom.becker@icloud.com', 'e0f73c61') },
    { id: 'w3', status: 'invited', invitedAt: '2026-10-12T00:00:00.000Z', respondedAt: null, user: witnessUser('u-w3', 'lena.ortiz@gmail.com', 'd04c7718') },
  ],
};
export const witnessInvitations = {
  invitations: [{ id: 'inv1', owner: { id: 'o1', email: 'r.okafor@gmail.com', displayName: null }, invitedAt: '2026-10-13T12:00:00.000Z' }],
  serving: [] as unknown[],
};

// Quorum (slice C): the owners I serve, the release requests I can see, and the owner's own request history.
export const annaPerson = { id: 'o-anna', email: 'anna.lind@gmail.com', displayName: null };
export const openRequest = {
  id: 'req-1', owner: annaPerson, openedBy: { id: 'u-jpark', email: 'j.park@outlook.com', displayName: null }, state: 'open', requiredVotes: 2,
  openedAt: '2026-10-13T14:02:00.000Z', myVote: false,
  votes: [{ witnessUserId: 'u-jpark', displayName: null, email: 'j.park@outlook.com', votedAt: '2026-10-13T14:02:00.000Z' }],
  rules: [{ ruleId: 'r-a', sharesStale: false, state: 'active', recipients: [] }], myShares: [],
};
export const quorum: { serving: unknown[]; requests: unknown[]; mine: unknown[] } = { serving: [], requests: [], mine: [] };
export function resetQuorum() {
  quorum.serving = [];
  quorum.requests = [];
  quorum.mine = [];
}

export const vaultUser = { ...fx.user, ...fx.vault };

// Handoff rules: one active rule on the Recovery codes folder, one released by timer on the deed, and one notice for me.
export const rulePeople = [
  { userId: 'u-daniel', email: 'daniel.hale@gmail.com', displayName: null, notifiedAt: null },
  { userId: 'u-sam', email: 'sam.hale@proton.me', displayName: null, notifiedAt: null },
];
export const handoffRules = [
  {
    id: 'rule-codes', folderId: 'folder-codes', periodDays: 365, state: 'active', createdAt: '2026-10-03T12:00:00.000Z',
    nextCheckInAt: '2027-10-14T12:00:00.000Z', warningAt: '2027-07-15T12:00:00.000Z', sharesStale: false, coverageGaps: 0, recipients: rulePeople,
  },
  {
    id: 'rule-deed', fileId: 'file-deed', periodDays: 90, state: 'released_timer', createdAt: '2026-05-01T12:00:00.000Z',
    nextCheckInAt: null, warningAt: null, sharesStale: false, coverageGaps: 0, recipients: rulePeople.slice(0, 1), releasedAt: '2026-10-10T12:00:00.000Z',
  },
];
export const handoffForMe = [{ id: 'notice-1', owner: { id: 'o-tom', email: 'tom.becker@icloud.com', displayName: null }, state: 'active', createdAt: '2026-10-12T12:00:00.000Z' }];
export const recipientSpki: string = fx.vault.publicKey;
export const recipientLookup = {
  id: 'u-daniel',
  email: 'daniel.hale@gmail.com',
  publicKey: recipientSpki,
  fingerprint: createHash('sha256').update(Buffer.from(recipientSpki, 'base64')).digest('hex'),
  trust: null,
};

/** Every request the signed-in screens make. Anything else answers 404, which the console check catches. */
export interface VaultScenario {
  /** The keyholders the owner has. Defaults to Priya, Tom and Lena. */
  witnesses?: typeof witnessSet;
  /** The owner's handoff rules. Defaults to the two on the Recovery codes folder and the deed. */
  rules?: unknown[];
  /** Rules other people made for this account. */
  forMe?: unknown[];
  /** Invitations to be someone's keyholder. */
  invitations?: typeof witnessInvitations;
  /** Who the recipient lookup finds. Defaults to Daniel. */
  recipient?: { id: string; email: string };
}

export async function mockVaultApi(page: Page, scenario: VaultScenario = {}) {
  resetQuorum();
  await page.route('**/api/**', async (route: Route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^.*?\/api/, '');
    const method = route.request().method();
    if (method === 'GET') {
      if (path === '/users/profile') return route.fulfill(ok(fx.user));
      if (path === '/storage/stats') return route.fulfill(ok(fx.stats));
      if (path === '/limits') return route.fulfill(ok({ maxFileSize: 256 * 1024 * 1024 }));
      if (path === '/files') {
        const rows = fx.files[url.searchParams.get('folderId') ?? 'root'] ?? [];
        return route.fulfill(ok(rows.map((f: { id: string }) => (f.id === 'file-deed' ? { ...f, shareCount: 1 } : f))));
      }
      if (path === '/handoff/rules') return route.fulfill(ok(scenario.rules ?? handoffRules));
      if (path === '/handoff/for-me') return route.fulfill(ok(scenario.forMe ?? handoffForMe));
      if (path === '/users/public-key') return route.fulfill(ok({ ...recipientLookup, ...scenario.recipient }));
      if (path === '/folders') return route.fulfill(ok(url.searchParams.get('parentId') ? [] : fx.folders));
      if (path.startsWith('/folders/')) {
        const folder = fx.folders.find((f: { id: string }) => path.endsWith(f.id));
        return route.fulfill(ok(folder?.id === 'folder-codes' ? { ...folder, ruleIds: ['rule-codes'] } : folder));
      }
      if (path === '/witnesses') return route.fulfill(ok(scenario.witnesses ?? witnessSet));
      if (path === '/witnesses/invitations') return route.fulfill(ok({ ...(scenario.invitations ?? witnessInvitations), serving: quorum.serving }));
      if (path === '/handoff/requests') return route.fulfill(ok(quorum.requests));
      if (path === '/handoff/requests/mine') return route.fulfill(ok(quorum.mine));
      if (path === '/shares/with-me') return route.fulfill(ok(fx.sharedWithMe));
      if (/^\/files\/[^/]+\/(shares|links)$/.test(path)) return route.fulfill(ok([]));
      const one = path.match(/^\/files\/([^/]+)$/);
      if (one) return route.fulfill(ok(Object.values<{ id: string }[]>(fx.files).flat().find((f) => f.id === one[1])));
    }
    if (method === 'POST' && path === '/handoff/requests') return route.fulfill(ok({ ...openRequest, openedBy: { id: 'u-me', email: fx.user.email, displayName: null }, votes: [] }));
    if (method === 'POST' && /^\/contacts\/[^/]+\/seen$/.test(path)) return route.fulfill(ok({ fingerprint: recipientLookup.fingerprint, verifiedInPerson: false, firstSeenAt: '', lastSeenAt: '' }));
    if (method === 'POST' && path === '/auth/refresh') return route.fulfill(ok({ accessToken: 'fixture-access', refreshToken: 'fixture-refresh', expiresIn: 900 }));
    return route.fulfill(fail(404, `Unmocked ${method} ${path}`));
  });
}

/** A saved, locked session: what a reload leaves behind. */
export async function seedSession(page: Page) {
  await page.addInitScript(
    ([tokens, user, vault]) => {
      localStorage.setItem('cs.tokens', JSON.stringify(tokens));
      localStorage.setItem('cs.user', JSON.stringify(user));
      localStorage.setItem('cs.vault', JSON.stringify(vault));
    },
    [fx.tokens, fx.user, fx.vault] as const
  );
}


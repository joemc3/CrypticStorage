import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { FIXTURE_PASSWORD } from './fixture-constants.ts';
import { mockVaultApi, seedSession, test, witnessUser, type VaultScenario } from './support.ts';

/**
 * The pictures on the screens: each is brought to its last phase (by its own timers, never by a fixed
 * wait), and the page must not scroll sideways. With FRAMES=<dir> set, every phase of every picture is saved
 * as a PNG of the visible screen, in the phone-light and desktop-light projects only. Without it nothing is written.
 *
 * The people and things are neutral on purpose: an owner Mara, keyholders Ana, Ben and Cy, a recipient Sam,
 * and the items Recovery codes, Wallet seed and House deed scan.jpg.
 */

const FRAMES = process.env.FRAMES;
const FRAMED = new Set(['phone-light', 'desktop-light']);

const PHASES = {
  keyholder: ['whole', 'split', 'alone', 'together'],
  quorum: ['held', 'one', 'all', 'other'],
  timer: ['start', 'signed-in', 'again', 'quiet', 'reminder', 'final', 'released'],
  walkthrough: ['safe', 'pieces', 'checkin', 'quiet', 'confirm', 'open', 'either'],
} as const;
type Scene = keyof typeof PHASES;

const at = (id: string, phase?: string) => `[data-scene="${id}"]${phase ? `[data-phase="${phase}"]` : ''}`;

async function noSideways(page: Page, where: string) {
  const w = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(w.scroll, `${where}: page is wider than the window`).toBeLessThanOrEqual(w.inner);
}

/**
 * Bring a picture to its last phase. With FRAMES on (and this project framed), stop at each phase on the way
 * and save the screen; a phase that passed while a frame was being written is simply not saved.
 */
async function play(page: Page, info: TestInfo, screen: string, id: Scene, last: string = PHASES[id][PHASES[id].length - 1]) {
  const scene = page.locator(at(id)).first();
  await expect(scene).toBeVisible();
  // A picture starts when it is seen, so bring it into the window first.
  await showWithSentence(scene);
  const phases: readonly string[] = PHASES[id];
  const upto = phases.slice(0, phases.indexOf(last) + 1);
  const framed = !!FRAMES && FRAMED.has(info.project.name);
  if (framed) {
    mkdirSync(FRAMES!, { recursive: true });
    const saved = new Set<string>();
    // The walk-through has its own controls beside the picture; the others carry theirs inside it.
    const pause = id === 'walkthrough' ? page.getByRole('button', { name: 'Pause the walk-through', exact: true }) : scene.getByRole('button', { name: 'Pause the picture', exact: true });
    const play = id === 'walkthrough' ? page.getByRole('button', { name: 'Play the walk-through', exact: true }) : scene.getByRole('button', { name: 'Play the picture', exact: true });
    for (const [i, phase] of upto.entries()) {
      const here = page.locator(at(id, phase)).first();
      // A later phase already showing means this one passed; skip it.
      await here.waitFor({ state: 'visible', timeout: 30_000 }).catch(() => undefined);
      if (saved.has(phase) || (await here.count()) === 0) continue;
      saved.add(phase);
      // Hold the phase still (the last one has no pause button), let its motion finish, then save.
      const paused = await pause.click({ timeout: 1500 }).then(() => true, () => false);
      await showWithSentence(scene);
      await page.waitForTimeout(4000);
      await page.screenshot({ path: join(FRAMES!, `${screen}-${info.project.name}-${String(i + 1).padStart(2, '0')}-${phase}.png`) });
      if (paused) await play.click().catch(() => undefined);
    }
  }
  await expect(page.locator(at(id, last)).first()).toBeVisible({ timeout: 60_000 });
  await noSideways(page, screen);
}

/** Scroll so the picture's own sentence is at the top, clear of the sticky bar, with the picture under it. */
async function showWithSentence(scene: Locator) {
  await scene.evaluate((el) => {
    // The nearest serif line before the picture: the one sentence (or fact) the picture goes with.
    let target: Element | null = null;
    for (let up: Element | null = el.parentElement; up && !target; up = up.parentElement) {
      const before = [...up.querySelectorAll('.font-serif')].filter((e) => e.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      target = before[before.length - 1] ?? null;
    }
    const lead = (target ?? el) as HTMLElement;
    lead.style.scrollMarginTop = '84px';
    lead.scrollIntoView({ block: 'start' });
  });
}

async function unlock(page: Page) {
  await page.goto('/dashboard');
  await page.getByLabel('Password').fill(FIXTURE_PASSWORD);
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible({ timeout: 30_000 });
}

/** Move inside the unlocked session, as a reload would lock it. */
async function inside(page: Page, path: string) {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

type Status = 'accepted' | 'invited';
const holder = (name: string, status: Status, fp: string) => ({
  id: `w-${name.toLowerCase()}`,
  status,
  invitedAt: '2026-09-04T00:00:00.000Z',
  respondedAt: status === 'accepted' ? '2026-09-04T00:00:00.000Z' : null,
  user: { ...witnessUser(`u-${name.toLowerCase()}`, `${name.toLowerCase()}@example.com`, fp), displayName: name },
});
const keyholders = (people: Array<[string, Status]>): NonNullable<VaultScenario['witnesses']> => ({
  threshold: 2,
  minN: 2,
  maxN: 7,
  witnesses: people.map(([name, status], i) => holder(name, status, ['91c27f3a', 'e0f73c61', 'd04c7718'][i])),
});
const neutral = (witnesses: NonNullable<VaultScenario['witnesses']>): VaultScenario => ({ witnesses, rules: [], forMe: [] });

test('landing: the walk-through reaches its last scene', async ({ page, watch: _ }, info) => {
  test.setTimeout(300_000);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A safe, not a drive.' })).toBeVisible();
  if (FRAMES && FRAMED.has(info.project.name)) {
    mkdirSync(FRAMES, { recursive: true });
    // The page fades in; this picture is only for people to look at.
    await page.waitForTimeout(1000);
    await page.screenshot({ path: join(FRAMES, `landing-${info.project.name}-00-top.png`) });
  }
  await play(page, info, 'landing', 'walkthrough');
});

test('create account, contract step 3: the keyholder picture, with the button in reach', async ({ page, watch: _ }, info) => {
  test.setTimeout(150_000);
  await page.goto('/register');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'I understand' }).click();
  await expect(page.getByRole('heading', { name: 'Keyholders you choose later can, together, release your items without you.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'I understand' })).toBeInViewport({ ratio: 1 });
  await play(page, info, 'contract', 'keyholder');
});

test('dashboard, first visit: the walk-through card', async ({ page, watch: _ }, info) => {
  test.setTimeout(300_000);
  await seedSession(page);
  await mockVaultApi(page, neutral({ threshold: 2, minN: 2, maxN: 7, witnesses: [] }));
  await unlock(page);
  await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choose your keyholders' })).toBeVisible();
  await play(page, info, 'dashboard', 'walkthrough');
});

test('Keyholders with nobody: the keyholder picture and the hint', async ({ page, watch: _ }, info) => {
  test.setTimeout(150_000);
  await seedSession(page);
  await mockVaultApi(page, neutral({ threshold: 2, minN: 2, maxN: 7, witnesses: [] }));
  await unlock(page);
  await inside(page, '/settings/witnesses');
  await expect(page.getByRole('heading', { name: 'Keyholders' })).toBeVisible();
  await expect(page.getByText('Add at least 2 to begin.')).toBeVisible();
  await expect(page.locator(at('quorum'))).toHaveCount(0);
  await play(page, info, 'keyholders-none', 'keyholder');
});

test('Keyholders with three people: the slots, and "+" changes sentence, slots and "Not needed" together', async ({ page, watch: _ }, info) => {
  test.setTimeout(150_000);
  await seedSession(page);
  await mockVaultApi(page, neutral(keyholders([['Ana', 'accepted'], ['Ben', 'accepted'], ['Cy', 'accepted']])));
  await unlock(page);
  await inside(page, '/settings/witnesses');
  await expect(page.getByRole('heading', { name: 'Keyholders' })).toBeVisible();
  await play(page, info, 'keyholders-three', 'quorum');

  const slots = page.locator(`${at('quorum')} [data-slot="filled"], ${at('quorum')} [data-slot="empty"]`);
  const spare = page.getByText('Not needed');
  await expect(page.getByText("Any 2 of your 3 keyholders together can release what you marked; one alone can't.")).toBeVisible();
  await expect(slots).toHaveCount(2);
  await expect(spare).toHaveCount(1);

  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByText("All 3 of your keyholders together can release what you marked; fewer can't.")).toBeVisible();
  await expect(slots).toHaveCount(3);
  // Everyone is needed, so nobody is left over once the lock is open.
  await expect(page.locator(at('quorum', 'all'))).toBeVisible({ timeout: 30_000 });
  await expect(spare).toHaveCount(0);
  await noSideways(page, 'keyholders-three after +');
});

test('Keyholders with one still invited: the picture shows who has not accepted', async ({ page, watch: _ }, info) => {
  test.setTimeout(150_000);
  await seedSession(page);
  await mockVaultApi(page, neutral(keyholders([['Ana', 'accepted'], ['Ben', 'accepted'], ['Cy', 'invited']])));
  await unlock(page);
  await inside(page, '/settings/witnesses');
  await expect(page.getByRole('heading', { name: 'Keyholders' })).toBeVisible();
  await expect(page.locator('[data-person][data-invited="true"]')).toHaveCount(1);
  // Two have accepted and two are needed, so there is no second set to show: it ends on "all".
  await play(page, info, 'keyholders-invited', 'quorum', 'all');
});

test('invitation: the keyholder picture from the invited side', async ({ page, watch: _ }, info) => {
  test.setTimeout(150_000);
  await seedSession(page);
  await mockVaultApi(page, {
    ...neutral(keyholders([])),
    invitations: {
      invitations: [{ id: 'inv1', owner: { id: 'o1', email: 'mara@example.com', displayName: 'Mara' }, invitedAt: '2026-10-13T12:00:00.000Z' }],
      serving: [],
    },
  });
  await unlock(page);
  await inside(page, '/witness/inv1');
  await expect(page.getByRole('heading', { name: 'Mara is asking you to be a keyholder.' })).toBeVisible();
  await expect(page.getByText("You'd keep one piece of a key. Alone it opens nothing; enough together release Mara's things to whoever Mara chose.")).toBeVisible();
  await play(page, info, 'invitation', 'keyholder');
});

test('rule sheet with a recipient and 90 days: the timer picture', async ({ page, watch: _ }, info) => {
  test.setTimeout(200_000);
  await seedSession(page);
  await mockVaultApi(page, { ...neutral(keyholders([['Ana', 'accepted'], ['Ben', 'accepted'], ['Cy', 'accepted']])), recipient: { id: 'u-sam', email: 'sam@example.com' } });
  await unlock(page);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Files', exact: true }).click();
  await page.getByRole('button', { name: 'Actions for Wallet seed.txt' }).click();
  await page.getByRole('menuitem', { name: 'Hand off…' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Add a recipient by email').fill('sam@example.com');
  await sheet.getByRole('button', { name: 'Check key' }).click();
  await sheet.getByRole('button', { name: 'Add recipient' }).click();
  await sheet.getByRole('button', { name: '90 days' }).click();
  await expect(sheet.getByText('sam@example.com receives Wallet seed.txt 90 days after you last sign in, or sooner if your keyholders agree.')).toBeVisible();
  await play(page, info, 'rule-sheet', 'timer');
});

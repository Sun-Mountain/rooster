import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { PrismaClient } from '../generated/prisma/client';
import { buildStagingFixtures, seedId, weekdays } from '../scripts/lib/staging-fixtures';
import { rebuildStagingDatabase, stagingSeedSettings } from '../scripts/lib/staging-seed';

const now = new Date('2028-02-29T23:59:00Z');
const fixtures = buildStagingFixtures('test-hash-not-a-password', now);
const args = ['--confirm-database', 'rooster_staging'];
const env = {
  APP_ENV: 'staging', STAGING_DATABASE_URL: 'postgresql://seed:secret@localhost/rooster_staging',
  STAGING_SEED_PASSWORD: 'Test-only-password-123',
};

test('requires explicit staging environment, URL, exact confirmation, and a valid password', () => {
  for (const override of [
    { APP_ENV: undefined }, { APP_ENV: 'production' }, { APP_ENV: 'development' },
    { STAGING_DATABASE_URL: undefined }, { STAGING_DATABASE_URL: 'not-a-url-secret' },
    { STAGING_DATABASE_URL: 'https://localhost/rooster_staging' },
    { STAGING_DATABASE_URL: 'postgresql://localhost/' },
    { STAGING_DATABASE_URL: 'postgresql://localhost/%ZZ' },
    { STAGING_DATABASE_URL: 'postgresql://localhost/wrong_database' },
    { STAGING_SEED_PASSWORD: undefined }, { STAGING_SEED_PASSWORD: 'short' },
    { STAGING_SEED_PASSWORD: 'x'.repeat(129) },
  ]) {
    assert.throws(() => stagingSeedSettings({ ...env, ...override }, args), /Staging seed blocked/);
  }
  for (const invalid of [[], [args[0]], [...args, '--force'], ['--force', args[1]]]) {
    assert.throws(() => stagingSeedSettings(env, invalid), /Usage:/);
  }
  assert.throws(() => stagingSeedSettings({
    ...env, STAGING_DATABASE_URL: undefined, DATABASE_URL: env.STAGING_DATABASE_URL,
  }, args), /STAGING_DATABASE_URL is required/);
});

test('rejects production markers and target-overriding query parameters', () => {
  for (const host of ['prod.example.test', 'rooster-production.example.test']) {
    assert.throws(() => stagingSeedSettings({
      ...env, STAGING_DATABASE_URL: `postgresql://${host}/rooster_staging`,
    }, args), /production marker/);
  }
  for (const database of ['production', 'rooster_prod', 'prod-rooster']) {
    assert.throws(() => stagingSeedSettings({
      ...env, STAGING_DATABASE_URL: `postgresql://localhost/${database}`,
    }, [args[0], database]), /production marker/);
  }
  for (const option of ['database=prod', 'host=prod', 'dbname=prod', 'user=admin', 'password=other', 'options=-csearch_path=other']) {
    assert.throws(() => stagingSeedSettings({
      ...env, STAGING_DATABASE_URL: `${env.STAGING_DATABASE_URL}?${option}`,
    }, args), /unsupported URL query option/);
  }
});

test('allows staging production builds, SSL settings, and encoded database names without leaking secrets', () => {
  const settings = stagingSeedSettings({
    ...env, NODE_ENV: 'production', STAGING_DATABASE_URL: `${env.STAGING_DATABASE_URL}?sslmode=require`,
  }, args);
  assert.equal(settings.database, 'rooster_staging');
  assert.equal(new URL(settings.connectionString).searchParams.get('sslmode'), 'require');
  assert.equal(stagingSeedSettings({
    ...env, STAGING_DATABASE_URL: 'postgresql://localhost/rooster%5Fstaging',
  }, args).database, 'rooster_staging');
  assert.throws(() => stagingSeedSettings({ ...env, STAGING_DATABASE_URL: 'secret' }, args), (error) => {
    assert.ok(error instanceof Error);
    assert.equal(error.message.includes('secret'), false);
    return true;
  });
});

test('unsafe CLI invocation fails before any connection and does not print secrets', () => {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/seed-staging.ts', ...args], {
    env: { ...process.env, ...env, APP_ENV: 'production' }, encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /APP_ENV must be staging/);
  assert.equal(`${result.stderr}${result.stdout}`.includes(env.STAGING_SEED_PASSWORD), false);
  assert.equal(`${result.stderr}${result.stdout}`.includes(env.STAGING_DATABASE_URL), false);
});

test('every schema model and scalar field has fixtures; IDs and unique fields do not collide', () => {
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  const models = [...schema.matchAll(/model (\w+) \{([\s\S]*?)^\}/gm)];
  assert.equal(models.length, Object.keys(fixtures).length);
  for (const [, name, body] of models) {
    const key = `${name[0].toLowerCase()}${name.slice(1)}`;
    const rows = Object.entries(fixtures).find(([table]) => table === key)?.[1];
    assert.ok(rows?.length, `Missing model ${name}`);
    const ids = rows.map((row) => row.id);
    assert.equal(new Set(ids).size, rows.length, `Duplicate IDs in ${name}`);
    for (const [, field, type] of body.matchAll(/^\s*(\w+)\s+(String|Int|Float|Boolean|DateTime|Role|TermStatus)(?:\?|\[\])?\s/gm)) {
      assert.ok(rows.some((row) => Object.hasOwn(row, field)), `No fixture value for ${name}.${field} (${type})`);
    }
  }
  for (const values of [
    fixtures.user.map((row) => row.email), fixtures.session.map((row) => row.token),
    fixtures.contactAddress.map((row) => row.userId), fixtures.emergencyContact.map((row) => row.userId),
    fixtures.classTeacherProfile.map((row) => row.userId),
    fixtures.cart.map((row) => row.userId), fixtures.cartItem.map((row) => row.cartId),
  ]) assert.equal(new Set(values).size, values.length);
});

test('all FK and unenforced legacy links point to real fixtures', () => {
  const exists = (rows: { id?: string }[], id: string | null | undefined) => {
    assert.ok(id && rows.some((row) => row.id === id), `Missing referenced ID ${id}`);
  };
  for (const row of [...fixtures.contactAddress, ...fixtures.emergencyContact,
    ...fixtures.classTeacherProfile, ...fixtures.rosterItem, ...fixtures.account, ...fixtures.session]) {
    exists(fixtures.user, row.userId);
  }
  for (const row of fixtures.classTermDetails) {
    exists(fixtures.class, row.classId);
    exists(fixtures.term, row.termId);
    if (row.locationId) exists(fixtures.location, row.locationId);
  }
  for (const row of fixtures.classInstance) exists(fixtures.classTermDetails, row.classTermDetailsId);
  for (const row of fixtures.cart) exists(fixtures.user, row.userId);
  for (const row of fixtures.cartItem) {
    exists(fixtures.cart, row.cartId);
    exists(fixtures.classInstance, row.lineItemId);
  }
  for (const row of fixtures.rosterItem) {
    exists(fixtures.classTermDetails, row.classTermRosterId);
    const offering = fixtures.classTermDetails.find((item) => item.id === row.classTermRosterId)!;
    assert.ok(fixtures.termSignUp.some((item) => item.userid === row.userId && item.termid === offering.termId));
  }
  for (const row of fixtures.termSignUp) {
    exists(fixtures.term, row.termid);
    exists(fixtures.user, row.userid);
  }
  for (const row of fixtures.termTeacher) {
    exists(fixtures.term, row.termid);
    exists(fixtures.class, row.classid);
    exists(fixtures.classTeacherProfile, row.teacherid);
  }
  for (const row of fixtures.equipment) exists(fixtures.location, row.location);
  for (const row of fixtures.equipmentSignup) {
    exists(fixtures.equipment, row.equipmentid);
    exists(fixtures.user, row.userId);
    exists(fixtures.term, row.termId);
  }
});

test('covers all enums, pagination, missing/null/empty/Unicode/long values and profile states', () => {
  assert.deepEqual(new Set(fixtures.user.map((row) => row.role)), new Set(['USER', 'ADMIN', 'SUPER']));
  assert.deepEqual(new Set(fixtures.term.map((row) => row.status ?? 'DRAFT')), new Set(['DRAFT', 'LIVE', 'ENDED']));
  assert.deepEqual(new Set(fixtures.openPractice.map((row) => row.repeatType)), new Set(['ONCE', 'WEEKLY']));
  assert.ok(fixtures.user.length > 25);
  assert.ok(fixtures.user.some((row) => !row.emailVerified));
  assert.ok(fixtures.user.some((row) => /[^\x00-\x7F]/.test(row.name)));
  assert.ok(fixtures.user.some((row) => row.name.length > 100));
  for (const value of [null, '']) assert.ok(fixtures.user.some((row) => row.pronouns === value));
  assert.equal(fixtures.contactAddress.some((row) => row.userId === seedId('minimal')), false);
  assert.ok(fixtures.contactAddress.some((row) => row.country === 'Canada'));
  assert.ok(fixtures.contactAddress.some((row) => row.country === undefined));
  assert.equal(fixtures.account.some((row) => row.userId === seedId('minimal') && row.providerId === 'credential'), false);
});

test('date, price, capacity, weekday, scheduling, and enrollment scenarios meet their exact thresholds', () => {
  const today = now.toISOString().slice(0, 10);
  for (const term of fixtures.term) {
    assert.ok(term.startDate <= term.endDate);
    assert.equal(new Date(`${term.startDate}T00:00:00Z`).toISOString().slice(0, 10), term.startDate);
    if (term.status === 'ENDED') assert.ok(term.endDate < today);
    if (term.id === seedId('live')) assert.ok(term.startDate <= today && term.endDate >= today);
    if (term.id === seedId('upcoming')) assert.ok(term.startDate > today);
  }
  for (const [name, expected] of [['open', 0], ['partial', 2], ['full', 4], ['one-left', 3], ['private', 1]] as const) {
    const offering = fixtures.classTermDetails.find((row) => row.id === seedId(name))!;
    const roster = fixtures.rosterItem.filter((row) => row.classTermRosterId === offering.id);
    assert.equal(roster.length, expected);
    assert.ok(roster.length <= offering.capacity);
    assert.equal(new Set(roster.map((row) => row.userId)).size, roster.length);
    if (name === 'full') assert.equal(roster.length, offering.capacity);
    if (name === 'one-left') assert.equal(offering.capacity - roster.length, 1);
  }
  assert.ok(fixtures.classTermDetails.some((row) => row.price === 0));
  assert.ok(fixtures.classTermDetails.some((row) => row.price === 0.01));
  assert.ok(fixtures.classTermDetails.some((row) => row.price === 9999.99));
  const days = fixtures.classInstance.flatMap((row) => row.daysOfTheWeek as string[]);
  assert.deepEqual(new Set(days), new Set(weekdays));
  for (const schedule of fixtures.classInstance) {
    assert.match(schedule.startTime, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
    assert.ok(schedule.startTime < schedule.endTime);
  }
  assert.ok(fixtures.classInstance.filter((row) => row.classTermDetailsId === seedId('partial')).length > 1);
  assert.equal(fixtures.classInstance.some((row) => row.classTermDetailsId === seedId('unscheduled')), false);
  assert.equal(fixtures.classTermDetails.some((row) => row.termId === seedId('empty-term')), false);
});

test('uses Better Auth password hashes and seeds no usable session or verification tokens', async () => {
  const hash = await hashPassword(env.STAGING_SEED_PASSWORD);
  assert.ok(await verifyPassword({ hash, password: env.STAGING_SEED_PASSWORD }));
  assert.equal(await verifyPassword({ hash, password: 'wrong-password' }), false);
  const data = buildStagingFixtures(hash, now);
  for (const role of ['USER', 'ADMIN', 'SUPER']) {
    const user = data.user.find((row) => row.role === role && row.emailVerified)!;
    const account = data.account.find((row) => row.userId === user.id && row.providerId === 'credential')!;
    assert.equal(account.accountId, user.id);
    assert.equal(account.password, hash);
  }
  for (const session of data.session) assert.ok(new Date(session.expiresAt) < now);
  for (const verification of data.verification) assert.match(verification.identifier, /^staging-seed-inert-/);
  assert.deepEqual(buildStagingFixtures(hash, now), data);
});

const integrationUrl = process.env.STAGING_SEED_TEST_DATABASE_URL;
test('PostgreSQL: wipes all tables, verifies persisted data, repeats cleanly, and rolls back failures',
  { skip: !integrationUrl }, async () => {
    const database = decodeURIComponent(new URL(integrationUrl!).pathname.slice(1));
    assert.match(database, /(^|[^a-z])test([^a-z]|$)/i, 'Integration database must have a test marker');
    const settings = stagingSeedSettings({
      ...env, STAGING_DATABASE_URL: integrationUrl,
    }, ['--confirm-database', database]);
    const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: settings.connectionString }) });
    try {
      await db.user.create({ data: {
        id: 'existing-seed-test-user', email: 'existing@seed-test.example.test',
        firstName: 'Existing', lastName: 'User', name: 'Existing User', emailVerified: true,
      } });
      const counts = await rebuildStagingDatabase(db, fixtures, database);
      assert.equal(await db.user.findUnique({ where: { id: 'existing-seed-test-user' } }), null);
      for (const [table, rows] of Object.entries(fixtures)) assert.equal(counts[table], rows.length);
      assert.deepEqual(await rebuildStagingDatabase(db, fixtures, database), counts);
      const details = await db.classTermDetails.findUniqueOrThrow({
        where: { id: seedId('partial') }, include: { classInstances: true, location: true, term: true },
      });
      assert.equal(details.classInstances.length, 3);
      assert.equal(details.term.status, 'LIVE');
      assert.equal(details.location?.type, 'Indoor');
      const full = await db.user.findUniqueOrThrow({
        where: { id: seedId('user') }, include: { contact: true, emergency: true, classes: true, accounts: true },
      });
      assert.equal(full.contact?.zip, '01234');
      assert.equal(full.emergency?.relationship, 'Friend');
      assert.ok(full.classes.length > 1);
      assert.equal(full.accounts[0].providerId, 'credential');
      const broken = buildStagingFixtures('broken', now);
      broken.user[1].email = broken.user[0].email;
      await assert.rejects(rebuildStagingDatabase(db, broken, database));
      assert.equal(await db.user.count(), fixtures.user.length);
      assert.deepEqual(await db.user.findUnique({ where: { id: seedId('user') } }), {
        ...fixtures.user[0],
      });
      await assert.rejects(rebuildStagingDatabase(db, fixtures, 'not-the-connected-database'), /does not match confirmation/);
      assert.equal(await db.user.count(), fixtures.user.length);
    } finally {
      await db.$disconnect();
    }
  });

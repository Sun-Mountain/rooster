import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { StagingFixtures } from './staging-fixtures';

export function stagingSeedSettings(env: NodeJS.ProcessEnv, args: string[]) {
  if (args.length !== 2 || args[0] !== '--confirm-database' || !args[1]) {
    throw new Error('Usage: pnpm db:seed:staging --confirm-database <exact-database-name>');
  }
  if (env.APP_ENV?.toLowerCase() !== 'staging') {
    throw new Error('Staging seed blocked: APP_ENV must be staging (NODE_ENV may be production for staging builds).');
  }
  if (!env.STAGING_DATABASE_URL) {
    throw new Error('Staging seed blocked: STAGING_DATABASE_URL is required; DATABASE_URL is never used.');
  }
  let url: URL;
  try {
    url = new URL(env.STAGING_DATABASE_URL);
  } catch {
    throw new Error('Staging seed blocked: STAGING_DATABASE_URL must be a valid PostgreSQL URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) {
    throw new Error('Staging seed blocked: a PostgreSQL URL with a host is required.');
  }
  let database: string;
  try {
    database = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw new Error('Staging seed blocked: invalid database name encoding.');
  }
  if (!database || database.includes('/') || database !== args[1]) {
    throw new Error('Staging seed blocked: confirmation must exactly match the URL database name.');
  }
  // pg query options can override the database, host, and credentials in the URL.
  const allowedOptions = new Set(['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'connect_timeout', 'application_name']);
  for (const key of url.searchParams.keys()) {
    if (!allowedOptions.has(key)) {
      throw new Error('Staging seed blocked: unsupported URL query option; put host, database, and credentials in the URL.');
    }
  }
  if (/(^|[^a-z])(prod|production)([^a-z]|$)/i.test(`${url.hostname} ${database}`)) {
    throw new Error('Staging seed blocked: target contains a production marker.');
  }
  const password = env.STAGING_SEED_PASSWORD;
  if (!password || password.length < 12 || password.length > 128) {
    throw new Error('Staging seed blocked: STAGING_SEED_PASSWORD must contain 12-128 characters.');
  }
  return { connectionString: url.toString(), database, host: url.hostname, password };
}

function tables(tx: Prisma.TransactionClient, data: StagingFixtures) {
  // Parent-first insertion; reverse order for deletion, including unenforced legacy links.
  return [
    { name: 'user', rows: data.user, clear: () => tx.user.deleteMany(), create: () => tx.user.createMany({ data: data.user }), count: () => tx.user.count() },
    { name: 'contactAddress', rows: data.contactAddress, clear: () => tx.contactAddress.deleteMany(), create: () => tx.contactAddress.createMany({ data: data.contactAddress }), count: () => tx.contactAddress.count() },
    { name: 'emergencyContact', rows: data.emergencyContact, clear: () => tx.emergencyContact.deleteMany(), create: () => tx.emergencyContact.createMany({ data: data.emergencyContact }), count: () => tx.emergencyContact.count() },
    { name: 'classTeacherProfile', rows: data.classTeacherProfile, clear: () => tx.classTeacherProfile.deleteMany(), create: () => tx.classTeacherProfile.createMany({ data: data.classTeacherProfile }), count: () => tx.classTeacherProfile.count() },
    { name: 'location', rows: data.location, clear: () => tx.location.deleteMany(), create: () => tx.location.createMany({ data: data.location }), count: () => tx.location.count() },
    { name: 'term', rows: data.term, clear: () => tx.term.deleteMany(), create: () => tx.term.createMany({ data: data.term }), count: () => tx.term.count() },
    { name: 'class', rows: data.class, clear: () => tx.class.deleteMany(), create: () => tx.class.createMany({ data: data.class }), count: () => tx.class.count() },
    { name: 'classTermDetails', rows: data.classTermDetails, clear: () => tx.classTermDetails.deleteMany(), create: () => tx.classTermDetails.createMany({ data: data.classTermDetails }), count: () => tx.classTermDetails.count() },
    { name: 'classInstance', rows: data.classInstance, clear: () => tx.classInstance.deleteMany(), create: () => tx.classInstance.createMany({ data: data.classInstance }), count: () => tx.classInstance.count() },
    { name: 'rosterItem', rows: data.rosterItem, clear: () => tx.rosterItem.deleteMany(), create: () => tx.rosterItem.createMany({ data: data.rosterItem }), count: () => tx.rosterItem.count() },
    { name: 'termSignUp', rows: data.termSignUp, clear: () => tx.termSignUp.deleteMany(), create: () => tx.termSignUp.createMany({ data: data.termSignUp }), count: () => tx.termSignUp.count() },
    { name: 'termTeacher', rows: data.termTeacher, clear: () => tx.termTeacher.deleteMany(), create: () => tx.termTeacher.createMany({ data: data.termTeacher }), count: () => tx.termTeacher.count() },
    { name: 'equipment', rows: data.equipment, clear: () => tx.equipment.deleteMany(), create: () => tx.equipment.createMany({ data: data.equipment }), count: () => tx.equipment.count() },
    { name: 'equipmentSignup', rows: data.equipmentSignup, clear: () => tx.equipmentSignup.deleteMany(), create: () => tx.equipmentSignup.createMany({ data: data.equipmentSignup }), count: () => tx.equipmentSignup.count() },
    { name: 'account', rows: data.account, clear: () => tx.account.deleteMany(), create: () => tx.account.createMany({ data: data.account }), count: () => tx.account.count() },
    { name: 'session', rows: data.session, clear: () => tx.session.deleteMany(), create: () => tx.session.createMany({ data: data.session }), count: () => tx.session.count() },
    { name: 'verification', rows: data.verification, clear: () => tx.verification.deleteMany(), create: () => tx.verification.createMany({ data: data.verification }), count: () => tx.verification.count() },
    { name: 'cart', rows: data.cart, clear: () => tx.cart.deleteMany(), create: () => tx.cart.createMany({ data: data.cart }), count: () => tx.cart.count() },
    { name: 'cartItem', rows: data.cartItem, clear: () => tx.cartItem.deleteMany(), create: () => tx.cartItem.createMany({ data: data.cartItem }), count: () => tx.cartItem.count() },
    { name: 'openPractice', rows: data.openPractice, clear: () => tx.openPractice.deleteMany(), create: () => tx.openPractice.createMany({ data: data.openPractice }), count: () => tx.openPractice.count() },
  ];
}

export async function rebuildStagingDatabase(
  prisma: PrismaClient, data: StagingFixtures, database: string,
) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
    if (target[0]?.name !== database) {
      throw new Error('Staging seed blocked: connected database does not match confirmation.');
    }
    const seedTables = tables(tx, data);
    for (const table of [...seedTables].reverse()) await table.clear();
    for (const table of seedTables) await table.create();
    const counts: Record<string, number> = {};
    for (const table of seedTables) {
      const count = await table.count();
      if (count !== table.rows.length) {
        throw new Error(`Staging seed verification failed for ${table.name}: expected ${table.rows.length}, got ${count}.`);
      }
      counts[table.name] = count;
    }
    return counts;
  }, { timeout: 120_000, isolationLevel: 'Serializable' });
}

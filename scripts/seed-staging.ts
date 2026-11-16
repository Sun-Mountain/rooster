import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { buildStagingFixtures } from './lib/staging-fixtures';
import { rebuildStagingDatabase, stagingSeedSettings } from './lib/staging-seed';

async function main() {
  const settings = stagingSeedSettings(process.env, process.argv.slice(2));
  const fixtures = buildStagingFixtures(await hashPassword(settings.password));
  process.stdout.write(`WARNING: Replacing ALL application data in ${settings.database} on ${settings.host}.\n`);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: settings.connectionString }),
  });
  try {
    const counts = await rebuildStagingDatabase(prisma, fixtures, settings.database);
    process.stdout.write(`Staging seed committed and verified:\n${JSON.stringify(counts, null, 2)}\n`);
    process.stdout.write('Logins: user@staging.example.test, admin@staging.example.test, super@staging.example.test\n');
    process.stdout.write('Use STAGING_SEED_PASSWORD to sign in. unverified@staging.example.test intentionally requires verification.\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  // Do not dump driver errors: they may include connection credentials.
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code
    : error instanceof Prisma.PrismaClientInitializationError ? error.errorCode : undefined;
  const detail = error instanceof Error && (error.message.startsWith('Staging seed') || error.message.startsWith('Usage:'))
    ? error.message
    : `Staging seed failed${code ? ` (${code})` : ''}; check connectivity, migrations, and permissions. An uncommitted seed transaction is rolled back.`;
  process.stderr.write(`${detail}\n`);
  process.exitCode = 1;
});

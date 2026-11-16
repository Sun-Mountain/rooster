import 'dotenv/config';
import { parseArgs } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { logger } from '../src/helpers/logger';
import { importRecords, parseImport } from './lib/csv-import';
import { importConnectionString } from './lib/import-connection';
import { readSpreadsheetAsCsv } from './lib/xlsx-import';

async function main() {
  const { values } = parseArgs({
    options: {
      roster: { type: 'string' },
      classes: { type: 'string' },
      'database-url': { type: 'string' },
      'database-password': { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const usage = 'Usage: pnpm db:import --roster <users.csv|xlsx|xls> --classes <classes.csv|xlsx|xls> [--database-url <postgresql://user@host:5432/database>] [--database-password <password>] [--dry-run]';
  if (values.help) {
    process.stdout.write(`${usage}\n`);
    return;
  }
  if (!values.roster || !values.classes) throw new Error(usage);
  const [roster, classes] = await Promise.all([
    readSpreadsheetAsCsv(values.roster), readSpreadsheetAsCsv(values.classes),
  ]);
  const data = parseImport(roster, classes);
  if (values['dry-run']) {
    logger.info(`Import validation passed: ${data.users.length} users, ${data.classes.length} schedule rows. No database connection or writes; existing records were not checked.`);
    return;
  }
  const connectionString = importConnectionString(
    values['database-url'] ?? process.env.DATABASE_URL,
    values['database-password'] ?? process.env.DATABASE_PASSWORD,
  );
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    const counts = await prisma.$transaction((tx) => importRecords(tx, data), {
      isolationLevel: 'Serializable',
      timeout: 120_000,
    });
    logger.info(`Import committed: ${JSON.stringify(counts)} (processed counts, including updates).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  logger.error(`Data import failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

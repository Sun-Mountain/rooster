import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, mock, type TestContext } from 'node:test';
import * as XLSX from 'xlsx';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../generated/prisma/client';
import { importRecords, parseImport } from '../scripts/lib/csv-import';
import { importConnectionString } from '../scripts/lib/import-connection';
import { readSpreadsheetAsCsv } from '../scripts/lib/xlsx-import';

const roster = 'email,firstName,lastName\nALEX@example.com,Alex,River\n';
const headers = 'className,description,termName,startDate,endDate,weeks,price,capacity,daysOfTheWeek,startTime,endTime';
const row = 'Hoop,"Strength, balance",Spring 2027,2027-03-01,2027-04-23,8,120.00,12,Wednesday|Monday,18:00,19:00';
const classes = `${headers}\n${row}\n`;

async function workbookFile(t: TestContext, workbook: XLSX.WorkBook, bookType: 'xlsx' | 'xls' = 'xlsx') {
  const directory = await mkdtemp(join(tmpdir(), 'rooster-import-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, `input.${bookType}`);
  await writeFile(path, XLSX.write(workbook, { type: 'buffer', bookType }));
  return path;
}

for (const bookType of ['xlsx', 'xls'] as const) {
  for (const date1904 of [false, true]) {
    test(`reads native Excel dates, times, and formatted numbers (${bookType}, date1904=${date1904})`, async (t) => {
      const sheet = XLSX.utils.aoa_to_sheet([
        headers.split(','),
        ['Hoop', 'Strength, balance', 'Spring 2027',
          date1904 ? 44985 : 46447, date1904 ? 45038 : 46500,
          8, 120, 12, 'Wednesday|Monday', 0.75, 19 / 24],
      ]);
      sheet.D2.z = 'm/d/yy';
      sheet.E2.z = 'dd-mmm-yyyy';
      sheet.G2.z = '$#,##0.00';
      sheet.J2.z = 'h:mm AM/PM';
      sheet.K2.z = 'h:mm AM/PM';
      const workbook = XLSX.utils.book_new();
      workbook.Workbook = { WBProps: { date1904 } };
      XLSX.utils.book_append_sheet(workbook, sheet, 'Classes');
      const csv = await readSpreadsheetAsCsv(await workbookFile(t, workbook, bookType));
      assert.deepEqual(parseImport(roster, csv), parseImport(roster, classes));
    });
  }
}

test('preserves text, leading-zero identifiers, and multiline fields from the first sheet', async (t) => {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ['email', 'firstName', 'lastName', 'zip', 'phone', 'street1'],
    ['ALEX@example.com', 'Alex', 'River', '01001', '+1 555-0100', 'Unit "A",\nExample Street'],
    ['sam@example.com', 'Sam', 'River', 1001, '555-0101', ''],
  ]);
  sheet.D3.z = '00000';
  XLSX.utils.book_append_sheet(workbook, sheet, 'Users');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['ignored']]), 'Notes');
  const data = parseImport(await readSpreadsheetAsCsv(await workbookFile(t, workbook)), classes);
  assert.equal(data.users[0].zip, '01001');
  assert.equal(data.users[0].phone, '+1 555-0100');
  assert.equal(data.users[0].street1, 'Unit "A",\nExample Street');
  assert.equal(data.users[1].zip, '01001');
});

test('rejects invalid Excel dates, sub-minute times, formulas, and cell errors with cell context', async (t) => {
  for (const [header, cell] of [
    ['startDate', { t: 'n', v: 46447.5 }],
    ['startTime', { t: 'n', v: 0.75001 }],
    ['startTime', { t: 'n', v: 1 }],
    ['email', { t: 's', v: 'alex@example.com', f: '"alex@example.com"' }],
    ['email', { t: 'e', v: 7 }],
  ] satisfies [string, XLSX.CellObject][]) {
    const sheet = XLSX.utils.aoa_to_sheet([[header]]);
    sheet.A2 = cell;
    sheet['!ref'] = 'A1:A2';
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Data');
    await assert.rejects(readSpreadsheetAsCsv(await workbookFile(t, workbook)), /Data!A2:/);
  }
});

test('rejects empty worksheets and unsupported file extensions', async (t) => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([]), 'Empty');
  await assert.rejects(readSpreadsheetAsCsv(await workbookFile(t, workbook)), /first worksheet is empty/);
  await assert.rejects(readSpreadsheetAsCsv('users.txt'), /expected a .csv, .xlsx, or .xls/);
});

test('Excel templates produce the same validated data as the CSV templates', async () => {
  const [rosterCsv, classesCsv, rosterXlsx, classesXlsx] = await Promise.all([
    readSpreadsheetAsCsv('scripts/examples/roster.csv'),
    readSpreadsheetAsCsv('scripts/examples/classes.csv'),
    readSpreadsheetAsCsv('scripts/examples/roster.xlsx'),
    readSpreadsheetAsCsv('scripts/examples/classes.xlsx'),
  ]);
  assert.deepEqual(parseImport(rosterXlsx, classesXlsx), parseImport(rosterCsv, classesCsv));
});

test('connection URL retains existing credentials and connection options', () => {
  const url = new URL(importConnectionString('postgresql://admin:original@db:5432/rooster?sslmode=require'));
  assert.equal(url.username, 'admin');
  assert.equal(url.password, 'original');
  assert.equal(url.hostname, 'db');
  assert.equal(url.port, '5432');
  assert.equal(url.pathname, '/rooster');
  assert.equal(url.searchParams.get('sslmode'), 'require');
});

test('separate password overrides URL credentials and safely encodes special characters', () => {
  const password = 'space @:/?#%&+=\'"';
  const url = new URL(importConnectionString(
    'postgres://admin:old@db/rooster?password=query-secret&sslmode=require', password,
  ));
  assert.equal(decodeURIComponent(url.password), password);
  assert.equal(url.searchParams.has('password'), false);
  assert.equal(url.searchParams.get('sslmode'), 'require');
});

test('explicit empty password clears URL credentials rather than using the old password', () => {
  const url = new URL(importConnectionString('postgres://admin:old@db/rooster?password=old', ''));
  assert.equal(url.password, '');
  assert.equal(url.searchParams.has('password'), false);
});

test('invalid connection settings fail without exposing credentials', () => {
  assert.throws(() => importConnectionString(undefined), /--database-url or DATABASE_URL/);
  assert.throws(() => importConnectionString(''), /--database-url or DATABASE_URL/);
  for (const input of ['secret-not-a-url', 'https://admin:secret@db/rooster']) {
    assert.throws(() => importConnectionString(input), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /Database URL/);
      assert.equal(error.message.includes('secret'), false);
      return true;
    });
  }
});

test('normalizes emails, term names, numbers, and weekdays', () => {
  const data = parseImport(roster, classes);
  assert.equal(data.users[0].email, 'alex@example.com');
  assert.equal(data.classes[0].termName, 'spring-2027');
  assert.equal(data.classes[0].price, 120);
  assert.equal(data.classes[0].description, 'Strength, balance');
  assert.deepEqual(data.classes[0].daysOfTheWeek, ['Monday', 'Wednesday']);
  assert.equal(data.classes[0].status, undefined);
});

test('supports BOM, CRLF, multiline fields, and escaped quotes', () => {
  const csv = `\uFEFF${headers}\r\n${row.replace('"Strength, balance"', '"Strength,\r\n""balance"""')}\r\n`;
  assert.equal(parseImport(roster, csv).classes[0].description, 'Strength,\r\n"balance"');
});

test('blank optional fields become undefined to preserve existing values', () => {
  const data = parseImport('email,firstName,lastName,phone,pronouns\na@b.com,A,B,,\n', classes);
  assert.equal(data.users[0].phone, undefined);
  assert.equal(data.users[0].pronouns, undefined);
});

for (const [label, invalid] of [
  ['invalid calendar date', row.replace('2027-03-01', '2027-02-30')],
  ['reversed dates', row.replace('2027-04-23', '2027-01-01')],
  ['invalid time', row.replace('18:00', '25:00')],
  ['reversed times', row.replace('19:00', '17:00')],
  ['zero capacity', row.replace(',12,', ',0,')],
  ['fractional weeks', row.replace(',8,', ',1.5,')],
  ['negative price', row.replace('120.00', '-1')],
  ['excess price precision', row.replace('120.00', '1.001')],
  ['invalid weekday', row.replace('Wednesday|Monday', 'Mon')],
  ['duplicate weekday', row.replace('Wednesday|Monday', 'Monday|Monday')],
  ['blank weekday', row.replace('Wednesday|Monday', '')],
] as const) {
  test(`rejects ${label} with record context`, () => {
    assert.throws(() => parseImport(roster, `${headers}\n${invalid}`), /Classes, record 2:/);
  });
}

test('rejects missing, unknown, and duplicate headers, malformed CSV, and empty data', () => {
  for (const invalid of [
    'email,firstName\na@b.com,A',
    'email,firstName,lastName,role\na@b.com,A,B,ADMIN',
    'email,email,firstName,lastName\na@b.com,a@b.com,A,B',
    'email,firstName,lastName\n"unterminated,A,B',
    'email,firstName,lastName\n',
    '',
  ]) {
    assert.throws(() => parseImport(invalid, classes));
  }
});

test('rejects invalid and duplicate emails', () => {
  assert.throws(() => parseImport(roster.replace('ALEX@example.com', 'bad'), classes), /email/);
  assert.throws(() => parseImport(`${roster}alex@example.com,Other,Name`, classes), /duplicate email/);
});

test('rejects duplicate schedules and conflicting shared metadata', () => {
  assert.throws(() => parseImport(roster, `${classes}${row}`), /duplicate schedule/);
  for (const conflicting of [
    row.replace('120.00', '130.00'),
    row.replace('2027-04-23', '2027-04-24'),
    row.replace('Strength, balance', 'Different description'),
  ]) {
    assert.throws(() => parseImport(roster, `${classes}${conflicting}`), /conflicting metadata/);
  }
});

test('accepts multiple schedules and classes sharing a term', () => {
  const secondSchedule = row.replace('18:00,19:00', '19:00,20:00');
  const secondClass = row.replace('Hoop,', 'Silks,');
  assert.equal(parseImport(roster, `${classes}${secondSchedule}\n${secondClass}`).classes.length, 3);
});

function withMockMethods<T extends object>(target: T, methods: object): T {
  return new Proxy(target, {
    get(original, key, receiver) {
      return Object.prototype.hasOwnProperty.call(methods, key)
        ? Reflect.get(methods, key)
        : Reflect.get(original, key, receiver);
    },
  });
}

function databaseFixture() {
  const matches: {
    users: { id: string }[];
    classes: { id: string }[];
    terms: { id: string }[];
    details: { id: string }[];
    instances: { id: string; startTime: string; endTime: string; daysOfTheWeek: string[] }[];
  } = {
    users: [], classes: [], terms: [], details: [], instances: [],
  };
  const findUsers = mock.fn(async () => matches.users);
  const createUser = mock.fn(async (args: Prisma.UserCreateArgs) => ({ id: 'user-1', ...args.data }));
  const updateUser = mock.fn(async (args: Prisma.UserUpdateArgs) => ({ id: 'user-1', ...args.data }));
  const contact = mock.fn(async (args: Prisma.ContactAddressUpsertArgs) => args.create);
  const emergency = mock.fn(async (args: Prisma.EmergencyContactUpsertArgs) => args.create);
  const findClasses = mock.fn(async () => matches.classes);
  const createClass = mock.fn(async (args: Prisma.ClassCreateArgs) => ({ id: 'class-1', ...args.data }));
  const updateClass = mock.fn(async (args: Prisma.ClassUpdateArgs) => ({ id: 'class-1', ...args.data }));
  const findTerms = mock.fn(async () => matches.terms);
  const createTerm = mock.fn(async (args: Prisma.TermCreateArgs) => ({ id: 'term-1', ...args.data }));
  const updateTerm = mock.fn(async (args: Prisma.TermUpdateArgs) => ({ id: 'term-1', ...args.data }));
  const findDetails = mock.fn(async () => matches.details);
  const createDetails = mock.fn(async (args: Prisma.ClassTermDetailsCreateArgs) => ({ id: 'details-1', ...args.data }));
  const updateDetails = mock.fn(async (args: Prisma.ClassTermDetailsUpdateArgs) => ({ id: 'details-1', ...args.data }));
  const findInstances = mock.fn(async () => matches.instances);
  const createInstance = mock.fn(async (args: Prisma.ClassInstanceCreateArgs) => ({ id: 'instance-1', ...args.data }));
  const deleteInstances = mock.fn(async (args: Prisma.ClassInstanceDeleteManyArgs) => ({ count: 0, where: args.where }));
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: 'postgresql://unused:unused@localhost/unused' }),
  });
  const db = withMockMethods(client, {
    user: withMockMethods(client.user, { findMany: findUsers, create: createUser, update: updateUser }),
    contactAddress: withMockMethods(client.contactAddress, { upsert: contact }),
    emergencyContact: withMockMethods(client.emergencyContact, { upsert: emergency }),
    class: withMockMethods(client.class, { findMany: findClasses, create: createClass, update: updateClass }),
    term: withMockMethods(client.term, { findMany: findTerms, create: createTerm, update: updateTerm }),
    classTermDetails: withMockMethods(client.classTermDetails, {
      findMany: findDetails, create: createDetails, update: updateDetails,
    }),
    classInstance: withMockMethods(client.classInstance, {
      findMany: findInstances, create: createInstance, deleteMany: deleteInstances,
    }),
  });
  return {
    db, matches, findUsers, createUser, updateUser, contact, emergency, findClasses, createClass,
    updateClass, findTerms, createTerm, updateTerm, findDetails, createDetails,
    updateDetails, findInstances, createInstance, deleteInstances,
  };
}

test('creates linked records and safe user defaults', async () => {
  const f = databaseFixture();
  const counts = await importRecords(f.db, parseImport(roster, classes));
  assert.deepEqual(counts, { users: 1, classes: 1, terms: 1, offerings: 1, schedules: 1 });
  assert.equal(f.createUser.mock.calls[0].arguments[0]!.data.emailVerified, false);
  assert.equal(f.createUser.mock.calls[0].arguments[0]!.data.role, 'USER');
  assert.equal(f.createDetails.mock.calls[0].arguments[0]!.data.classId, 'class-1');
  assert.equal(f.createDetails.mock.calls[0].arguments[0]!.data.termId, 'term-1');
  assert.equal(f.createInstance.mock.calls[0].arguments[0]!.data.classTermDetailsId, 'details-1');
  assert.equal(f.contact.mock.callCount(), 0);
  assert.equal(f.emergency.mock.callCount(), 0);
});

test('repeat imports update matches, preserve roles, and retain identical schedule IDs', async () => {
  const f = databaseFixture();
  f.matches.users.push({ id: 'user-1' });
  f.matches.classes.push({ id: 'class-1' });
  f.matches.terms.push({ id: 'term-1' });
  f.matches.details.push({ id: 'details-1' });
  f.matches.instances.push({
    id: 'existing', startTime: '18:00', endTime: '19:00', daysOfTheWeek: ['Wednesday', 'Monday'],
  });
  await importRecords(f.db, parseImport(roster, classes));
  assert.equal(f.createUser.mock.callCount(), 0);
  assert.equal(f.createClass.mock.callCount(), 0);
  assert.equal(f.createTerm.mock.callCount(), 0);
  assert.equal(f.createDetails.mock.callCount(), 0);
  assert.equal(f.createInstance.mock.callCount(), 0);
  assert.equal(f.updateUser.mock.callCount(), 1);
  const update = f.updateUser.mock.calls[0].arguments[0]!.data;
  assert.equal('role' in update, false);
  assert.equal('emailVerified' in update, false);
  assert.deepEqual(f.deleteInstances.mock.calls[0].arguments[0]!.where, {
    classTermDetailsId: 'details-1', id: { notIn: ['existing'] },
  });
});

test('changed schedules are created and obsolete ones are excluded from retained IDs', async () => {
  const f = databaseFixture();
  f.matches.instances.push({
    id: 'old', startTime: '12:00', endTime: '13:00', daysOfTheWeek: ['Monday'],
  });
  await importRecords(f.db, parseImport(roster, classes));
  assert.equal(f.createInstance.mock.callCount(), 1);
  assert.deepEqual(f.deleteInstances.mock.calls[0].arguments[0]!.where, {
    classTermDetailsId: 'details-1', id: { notIn: ['instance-1'] },
  });
});

test('imports contact and emergency data without clearing omitted fields', async () => {
  const f = databaseFixture();
  const csv = 'email,firstName,lastName,phone,emergencyName\na@b.com,A,B,555-0100,Sam';
  await importRecords(f.db, parseImport(csv, classes));
  const contact = f.contact.mock.calls[0].arguments[0]!;
  assert.deepEqual(contact.where, { userId: 'user-1' });
  assert.equal(contact.update.phone, '555-0100');
  assert.equal(contact.update.street1, undefined);
  assert.equal(f.emergency.mock.calls[0].arguments[0]!.update.name, 'Sam');
});

test('refuses ambiguous database matches instead of choosing an arbitrary record', async () => {
  for (const entity of ['users', 'classes', 'terms', 'details'] as const) {
    const f = databaseFixture();
    f.matches[entity].push({ id: 'one' }, { id: 'two' });
    await assert.rejects(importRecords(f.db, parseImport(roster, classes)), /Ambiguous/);
  }
});

test('propagates database failures to the transaction owner', async () => {
  const f = databaseFixture();
  f.createInstance.mock.mockImplementation(async () => { throw new Error('database failure'); });
  await assert.rejects(importRecords(f.db, parseImport(roster, classes)), /database failure/);
});

test('documented templates validate and CLI dry-run accepts CSV, Excel, and mixed files without a database', () => {
  parseImport(
    readFileSync('scripts/examples/roster.csv', 'utf8'),
    readFileSync('scripts/examples/classes.csv', 'utf8'),
  );
  for (const [rosterExtension, classesExtension] of [['csv', 'csv'], ['xlsx', 'xlsx'], ['csv', 'xlsx']]) {
    const output = execFileSync(process.execPath, [
      '--import', 'tsx', 'scripts/import-csv.ts',
      '--roster', `scripts/examples/roster.${rosterExtension}`,
      '--classes', `scripts/examples/classes.${classesExtension}`, '--dry-run',
    ], { encoding: 'utf8', env: { ...process.env, DATABASE_URL: '' } });
    assert.match(output, /Import validation passed: 1 users, 1 schedule rows/);
    assert.match(output, /No database connection or writes/);
  }
});

test('CLI reports errors and exits nonzero for missing files and invalid arguments', () => {
  for (const args of [
    [],
    ['--unknown'],
    ['--roster', 'scripts/examples/does-not-exist.csv', '--classes', 'scripts/examples/classes.csv'],
  ]) {
    const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/import-csv.ts', ...args], {
      encoding: 'utf8',
    });

    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /Data import failed/);
  }
});

test('CLI accepts explicit database arguments during offline validation', () => {
  const output = execFileSync(process.execPath, [
    '--import', 'tsx', 'scripts/import-csv.ts',
    '--roster', 'scripts/examples/roster.csv', '--classes', 'scripts/examples/classes.csv',
    '--database-url', 'postgresql://admin@unused/rooster',
    '--database-password', 'not-a-real-password', '--dry-run',
  ], { encoding: 'utf8' });
  assert.match(output, /Import validation passed/);
  assert.equal(output.includes('not-a-real-password'), false);
});

test('CLI database URL overrides environment URL and rejects invalid input without connecting', () => {
  const result = spawnSync(process.execPath, [
    '--import', 'tsx', 'scripts/import-csv.ts',
    '--roster', 'scripts/examples/roster.csv', '--classes', 'scripts/examples/classes.csv',
    '--database-url', 'invalid-secret',
  ], { encoding: 'utf8', env: { ...process.env, DATABASE_URL: 'postgresql://admin@unused/rooster' } });
  assert.equal(result.status, 1);
  assert.match(result.stdout + result.stderr, /Database URL must be a valid PostgreSQL URL/);
  assert.equal((result.stdout + result.stderr).includes('invalid-secret'), false);
});

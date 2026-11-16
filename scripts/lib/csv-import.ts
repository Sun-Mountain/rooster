import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client';

const optionalText = z.string().optional().transform((value) => value || undefined);
const integer = (minimum: number) => z.string().regex(/^\d+$/)
  .transform(Number).pipe(z.number().int().min(minimum).max(2147483647));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, 'Expected a valid YYYY-MM-DD date');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:mm (24-hour time)');
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const userSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  pronouns: optionalText,
  otherPronouns: optionalText,
  street1: optionalText,
  street2: optionalText,
  city: optionalText,
  state: optionalText,
  zip: optionalText,
  country: optionalText,
  secondaryEmail: z.union([z.email(), z.literal('')]).optional()
    .transform((value) => value || undefined),
  phone: optionalText,
  preferredContact: optionalText,
  emergencyName: optionalText,
  emergencyRelationship: optionalText,
  emergencyPhone: optionalText,
}).strict();

const classSchema = z.object({
  className: z.string().min(1),
  description: optionalText,
  termName: z.string().min(1).transform((value) => value.replace(/\s+/g, '-').toLowerCase()),
  termDescription: optionalText,
  startDate: date,
  endDate: date,
  weeks: integer(1),
  status: z.enum(['DRAFT', 'LIVE', 'ENDED']).optional()
    .or(z.literal('')).transform((value) => value || undefined),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Expected a non-negative price with up to two decimals')
    .transform(Number).pipe(z.number().finite().max(Number.MAX_SAFE_INTEGER / 100)),
  capacity: integer(1),
  termSpecificDescription: optionalText,
  daysOfTheWeek: z.string().transform((value) => value.split('|').map((day) => day.trim()))
    .refine((days) => days.every((day) => weekdays.includes(day)) &&
      new Set(days).size === days.length, 'Use unique full weekday names separated by |')
    .transform((days) => weekdays.filter((day) => days.includes(day))),
  startTime: time,
  endTime: time,
}).strict().refine((row) => row.endDate >= row.startDate, {
  message: 'endDate must be on or after startDate',
  path: ['endDate'],
}).refine((row) => row.endTime > row.startTime, {
  message: 'endTime must be after startTime (overnight classes are not supported)',
  path: ['endTime'],
});

type ClassRow = z.infer<typeof classSchema>;
type UserRow = z.infer<typeof userSchema>;
export type ImportData = { users: UserRow[]; classes: ClassRow[] };

function readCsv<T>(text: string, label: string, required: string[], schema: z.ZodType<T>): T[] {
  let headers: string[] = [];
  const rows: unknown[] = parse(text, {
    bom: true,
    skip_empty_lines: true,
    trim: true,
    columns: (columns: string[]) => {
      headers = columns;
      if (new Set(columns).size !== columns.length || columns.some((column) => !column)) {
        throw new Error(`${label}: headers must be non-empty and unique`);
      }
      const missing = required.filter((column) => !columns.includes(column));
      if (missing.length) throw new Error(`${label}: missing headers: ${missing.join(', ')}`);
      return columns;
    },
  });
  if (!headers.length || !rows.length) throw new Error(`${label}: CSV must contain headers and at least one data row`);
  return rows.map((row, index) => {
    const result = schema.safeParse(row);
    if (!result.success) {
      throw new Error(`${label}, record ${index + 2}: ${result.error.issues
        .map((issue) => `${issue.path.join('.') || 'headers'}: ${issue.message}`).join('; ')}`);
    }
    return result.data;
  });
}

function termData(row: ClassRow) {
  return {
    name: row.termName,
    description: row.termDescription,
    startDate: row.startDate,
    endDate: row.endDate,
    weeks: row.weeks,
    status: row.status,
  };
}

function detailData(row: ClassRow) {
  return {
    price: row.price,
    capacity: row.capacity,
    termSpecificDescription: row.termSpecificDescription,
  };
}

function scheduleData(row: ClassRow) {
  return { daysOfTheWeek: row.daysOfTheWeek, startTime: row.startTime, endTime: row.endTime };
}

function pairKey(row: ClassRow) {
  return JSON.stringify([row.className, row.termName]);
}

export function parseImport(rosterCsv: string, classesCsv: string): ImportData {
  const users = readCsv(rosterCsv, 'Roster', ['email', 'firstName', 'lastName'], userSchema);
  const classes = readCsv(classesCsv, 'Classes', [
    'className', 'termName', 'startDate', 'endDate', 'weeks', 'price',
    'capacity', 'daysOfTheWeek', 'startTime', 'endTime',
  ], classSchema);
  const emails = new Set<string>();
  for (const user of users) {
    if (emails.has(user.email)) throw new Error('Roster: duplicate email in CSV');
    emails.add(user.email);
  }

  const definitions = new Map<string, string>();
  const schedules = new Set<string>();
  for (const row of classes) {
    const values = [
      [`class ${row.className}`, JSON.stringify({ description: row.description })],
      [`term ${row.termName}`, JSON.stringify(termData(row))],
      [`offering ${pairKey(row)}`, JSON.stringify(detailData(row))],
    ];
    for (const [key, value] of values) {
      if (definitions.has(key) && definitions.get(key) !== value) {
        throw new Error(`Classes: conflicting metadata for ${key}; repeat the same values on every row`);
      }
      definitions.set(key, value);
    }
    const key = JSON.stringify([pairKey(row), scheduleData(row)]);
    if (schedules.has(key)) throw new Error('Classes: duplicate schedule in CSV');
    schedules.add(key);
  }
  return { users, classes };
}

function singleMatch<T>(matches: T[], label: string): T | undefined {
  if (matches.length > 1) throw new Error(`Ambiguous ${label}: multiple database records match; resolve duplicates before importing`);
  return matches[0];
}

export async function importRecords(tx: Prisma.TransactionClient, data: ImportData) {
  for (const row of data.users) {
    const existing = singleMatch(await tx.user.findMany({
      where: { email: { equals: row.email, mode: 'insensitive' } }, take: 2,
    }), 'user email');
    const profile = {
      email: row.email, firstName: row.firstName, lastName: row.lastName,
      name: `${row.firstName} ${row.lastName}`,
      pronouns: row.pronouns, otherPronouns: row.otherPronouns,
    };
    const user = existing
      ? await tx.user.update({ where: { id: existing.id }, data: profile })
      : await tx.user.create({ data: { ...profile, emailVerified: false, role: 'USER' } });
    const contact = {
      street1: row.street1, street2: row.street2, city: row.city, state: row.state,
      zip: row.zip, country: row.country, secondaryEmail: row.secondaryEmail,
      phone: row.phone, preferredContact: row.preferredContact,
    };
    if (Object.values(contact).some((value) => value !== undefined)) {
      await tx.contactAddress.upsert({
        where: { userId: user.id }, update: contact, create: { userId: user.id, ...contact },
      });
    }
    const emergency = {
      name: row.emergencyName, relationship: row.emergencyRelationship, phone: row.emergencyPhone,
    };
    if (Object.values(emergency).some((value) => value !== undefined)) {
      await tx.emergencyContact.upsert({
        where: { userId: user.id }, update: emergency, create: { userId: user.id, ...emergency },
      });
    }
  }

  const classIds = new Map<string, string>();
  const termIds = new Map<string, string>();
  const offerings = new Map<string, ClassRow[]>();
  for (const row of data.classes) {
    if (!classIds.has(row.className)) {
      const existing = singleMatch(await tx.class.findMany({
        where: { name: row.className }, take: 2,
      }), 'class name');
      const values = { name: row.className, description: row.description };
      const record = existing
        ? await tx.class.update({ where: { id: existing.id }, data: values })
        : await tx.class.create({ data: values });
      classIds.set(row.className, record.id);
    }
    if (!termIds.has(row.termName)) {
      const existing = singleMatch(await tx.term.findMany({
        where: { name: row.termName }, take: 2,
      }), 'term name');
      const values = termData(row);
      const record = existing
        ? await tx.term.update({ where: { id: existing.id }, data: values })
        : await tx.term.create({ data: values });
      termIds.set(row.termName, record.id);
    }
    const key = pairKey(row);
    const group = offerings.get(key) ?? [];
    group.push(row);
    offerings.set(key, group);
  }

  for (const rows of offerings.values()) {
    const row = rows[0];
    const classId = classIds.get(row.className)!;
    const termId = termIds.get(row.termName)!;
    const existing = singleMatch(await tx.classTermDetails.findMany({
      where: { classId, termId }, take: 2,
    }), 'class/term offering');
    const record = existing
      ? await tx.classTermDetails.update({ where: { id: existing.id }, data: detailData(row) })
      : await tx.classTermDetails.create({ data: { classId, termId, ...detailData(row) } });
    const instances = await tx.classInstance.findMany({ where: { classTermDetailsId: record.id } });
    const keepIds: string[] = [];
    for (const schedule of rows) {
      const values = scheduleData(schedule);
      const match = instances.find((instance) => !keepIds.includes(instance.id) &&
        instance.startTime === values.startTime && instance.endTime === values.endTime &&
        JSON.stringify([...instance.daysOfTheWeek].sort()) === JSON.stringify([...values.daysOfTheWeek].sort()));
      if (match) {
        keepIds.push(match.id);
      } else {
        const created = await tx.classInstance.create({ data: { classTermDetailsId: record.id, ...values } });
        keepIds.push(created.id);
      }
    }
    await tx.classInstance.deleteMany({
      where: { classTermDetailsId: record.id, id: { notIn: keepIds } },
    });
  }
  return { users: data.users.length, classes: classIds.size, terms: termIds.size, offerings: offerings.size, schedules: data.classes.length };
}

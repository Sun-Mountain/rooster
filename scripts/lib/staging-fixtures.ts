import type { Prisma } from '../../generated/prisma/client';

export const seedId = (name: string) => `staging-seed-${name}`;
export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function buildStagingFixtures(passwordHash: string, now = new Date()) {
  const day = (offset: number) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  const past = new Date(now.getTime() - 86_400_000);
  const future = new Date(now.getTime() + 86_400_000);
  const timestamps = { createdAt: past, updatedAt: now };
  // Unicode, punctuation, and long strings intentionally exercise rendering and search.
  const names = [
    ['Student', 'Complete'], ['Admin', 'Complete'], ['Super', 'Complete'],
    ['Student', 'Unverified'], ['Student', 'Minimal'], ['Teacher', 'Complete'],
    ['Teacher', 'Minimal'], ['Zo\u00eb', "O'Connor-Smith"], ['\u674e', '\u660e'],
    ['Long'.repeat(20), 'Name'.repeat(20)],
  ];
  const user: Prisma.UserCreateManyInput[] = Array.from({ length: 40 }, (_, index) => {
    const [firstName, lastName] = names[index] ?? ['Student', String(index).padStart(2, '0')];
    const alias = ['user', 'admin', 'super', 'unverified', 'minimal', 'teacher', 'teacher-minimal'][index]
      ?? `student-${index}`;
    return {
      id: seedId(alias), name: `${firstName} ${lastName}`, firstName, lastName,
      email: `${alias}@staging.example.test`, emailVerified: index !== 3,
      role: index === 1 ? 'ADMIN' : index === 2 ? 'SUPER' : 'USER',
      pronouns: index === 4 ? null : ['she/her', 'he/him', 'they/them', 'other', ''][index % 5],
      otherPronouns: index === 3 ? 'ze/zir' : index === 4 ? null : '',
      image: index === 0 ? '/rooster.png' : index === 3 ? '' : null,
      ...timestamps,
    };
  });
  const contactAddress: Prisma.ContactAddressCreateManyInput[] = [
    {
      id: seedId('contact-full'), userId: seedId('user'),
      street1: '123 Example Street', street2: 'Unit 2', city: 'Example City',
      state: 'VT', zip: '01234', country: 'USA', secondaryEmail: 'secondary@staging.example.test',
      phone: '+1-202-555-0100', preferredContact: 'phone', ...timestamps,
    },
    {
      id: seedId('contact-international'), userId: seedId('student-7'),
      street1: '45 Example Road', street2: '', city: 'Montr\u00e9al',
      state: 'QC', zip: 'H0H 0H0', country: 'Canada', secondaryEmail: null,
      phone: '+1-202-555-0101', preferredContact: 'email', ...timestamps,
    },
    {
      id: seedId('contact-null'), userId: seedId('admin'),
      street1: null, street2: null, city: null, state: null, zip: null,
      country: null, secondaryEmail: null, phone: null, preferredContact: null, ...timestamps,
    },
    { id: seedId('contact-defaults'), userId: seedId('super'), ...timestamps },
  ];
  const emergencyContact: Prisma.EmergencyContactCreateManyInput[] = [
    { id: seedId('emergency-full'), userId: seedId('user'), name: 'Example Contact',
      relationship: 'Friend', phone: '+1-202-555-0102', ...timestamps },
    { id: seedId('emergency-partial'), userId: seedId('admin'), name: 'Example Parent',
      relationship: 'Parent', phone: null, ...timestamps },
    { id: seedId('emergency-null'), userId: seedId('super'), name: null,
      relationship: null, phone: null, ...timestamps },
    { id: seedId('emergency-empty'), userId: seedId('unverified'), name: '',
      relationship: '', phone: '', ...timestamps },
  ];
  const classTeacherProfile: Prisma.ClassTeacherProfileCreateManyInput[] = [
    { id: seedId('teacher-profile'), userId: seedId('teacher'), teacherName: 'Example Instructor',
      bio: 'A synthetic instructor.\nExperienced with silks and hoop.', ...timestamps },
    { id: seedId('teacher-profile-minimal'), userId: seedId('teacher-minimal'),
      teacherName: null, bio: null, ...timestamps },
  ];
  const location: Prisma.LocationCreateManyInput[] = [
    { id: seedId('indoor'), name: 'Staging Main Studio', type: 'Indoor',
      notes: 'Accessible entrance.\nMats available.', ...timestamps },
    { id: seedId('outdoor'), name: 'Staging Garden', type: 'Outdoor', notes: null, ...timestamps },
    { id: seedId('online'), name: 'Staging Online', type: 'Online', notes: '', ...timestamps },
    { id: seedId('unused-location'), name: 'Staging Unused Studio', type: 'Indoor',
      notes: 'No offerings assigned.', ...timestamps },
  ];
  const term: Prisma.TermCreateManyInput[] = [
    { id: seedId('live'), name: 'staging-live', description: 'Current enrollment and schedules.',
      startDate: day(-7), endDate: day(48), weeks: 8, status: 'LIVE', ...timestamps },
    { id: seedId('upcoming'), name: 'staging-upcoming', description: '',
      startDate: day(60), endDate: day(87), weeks: 4, status: 'LIVE', ...timestamps },
    { id: seedId('draft'), name: 'staging-draft', description: null,
      startDate: day(90), endDate: day(96), weeks: 1, status: 'DRAFT', ...timestamps },
    { id: seedId('ended'), name: 'staging-ended', description: 'Historical enrollments.',
      startDate: day(-90), endDate: day(-35), weeks: 8, status: 'ENDED', ...timestamps },
    { id: seedId('empty-term'), name: 'staging-empty', description: null,
      startDate: day(100), endDate: day(106), weeks: 1, ...timestamps },
  ];
  const classNames = ['Silks', 'Hoop', 'Trapeze', 'Acro', 'Hand Balancing', 'Open Practice',
    'Private Lesson', 'Unscheduled', 'Unused', 'Long Name '.repeat(12)];
  const classes: Prisma.ClassCreateManyInput[] = classNames.map((name, index) => ({
    id: seedId(`class-${index}`), name: `Staging ${name}`,
    description: index === 7 ? null : index === 8 ? '' : 'Synthetic class description.\nAll levels welcome.',
    ...timestamps,
  }));
  const offeringNames = ['open', 'partial', 'full', 'one-left', 'free', 'private', 'unscheduled',
    'upcoming-offering', 'draft-offering', 'ended-offering'];
  const classTermDetails: Prisma.ClassTermDetailsCreateManyInput[] = offeringNames.map((name, index) => ({
    id: seedId(name), classId: seedId(`class-${index === 9 ? 0 : index === 8 ? 1 : index}`),
    termId: seedId(index === 7 ? 'upcoming' : index === 8 ? 'draft' : index === 9 ? 'ended' : 'live'),
    price: index === 4 ? 0 : index === 5 ? 0.01 : index === 3 ? 9999.99 : 125.50,
    capacity: index === 5 ? 1 : index === 4 ? 100 : 4,
    locationId: index === 5 ? null : seedId(index === 3 ? 'online' : index === 4 ? 'outdoor' : 'indoor'),
    termSpecificDescription: index === 5 ? null : index === 6 ? '' : `Scenario: ${name}`,
    ...timestamps,
  }));
  const classInstance: Prisma.ClassInstanceCreateManyInput[] = classTermDetails
    .filter((offering) => offering.id !== seedId('unscheduled'))
    .map((offering, index) => ({
      id: seedId(`schedule-${index}`), classTermDetailsId: offering.id!,
      daysOfTheWeek: [weekdays[index % 7]],
      startTime: index === 0 ? '00:00' : '18:00', endTime: index === 0 ? '00:30' : '19:30',
      ...timestamps,
    }));
  classInstance.push({
    id: seedId('multi-day-schedule'), classTermDetailsId: seedId('partial'),
    daysOfTheWeek: ['Monday', 'Wednesday', 'Friday'], startTime: '09:00', endTime: '10:00', ...timestamps,
  }, {
    id: seedId('late-schedule'), classTermDetailsId: seedId('partial'),
    daysOfTheWeek: ['Sunday', 'Saturday'], startTime: '23:00', endTime: '23:59', ...timestamps,
  });
  const rosterItem: Prisma.RosterItemCreateManyInput[] = [];
  for (const [offering, count] of [['partial', 2], ['full', 4], ['one-left', 3],
    ['free', 1], ['private', 1], ['ended-offering', 2]] as const) {
    for (let index = 0; index < count; index++) {
      rosterItem.push({
        id: seedId(`roster-${offering}-${index}`), classTermRosterId: seedId(offering),
        userId: index === 0 ? seedId('user') : user[index + 9].id!, ...timestamps,
      });
    }
  }
  const termSignUp: Prisma.TermSignUpCreateManyInput[] = [];
  for (const row of rosterItem) {
    const offering = classTermDetails.find((item) => item.id === row.classTermRosterId)!;
    if (!termSignUp.some((item) => item.termid === offering.termId && item.userid === row.userId)) {
      termSignUp.push({ id: seedId(`term-signup-${termSignUp.length}`), termid: offering.termId, userid: row.userId });
    }
  }
  const termTeacher: Prisma.TermTeacherCreateManyInput[] = [
    { id: seedId('teacher-assignment'), termid: seedId('live'), classid: seedId('class-0'),
      teacherid: seedId('teacher-profile') },
    { id: seedId('co-teacher-assignment'), termid: seedId('live'), classid: seedId('class-0'),
      teacherid: seedId('teacher-profile-minimal') },
    { id: seedId('historical-teacher'), termid: seedId('ended'), classid: seedId('class-0'),
      teacherid: seedId('teacher-profile') },
  ];
  const equipment: Prisma.EquipmentCreateManyInput[] = [
    { id: seedId('silks-equipment'), name: 'Staging Silks', description: 'Synthetic apparatus.',
      image: '/rooster.png', location: seedId('indoor') },
    { id: seedId('hoop-equipment'), name: 'Staging Hoop', description: '', image: '', location: seedId('outdoor') },
    { id: seedId('unused-equipment'), name: 'Staging Unreserved Mats', description: 'No reservations.',
      image: '/rooster.png', location: seedId('indoor') },
  ];
  const equipmentSignup: Prisma.EquipmentSignupCreateManyInput[] = [
    { id: seedId('reservation-future'), equipmentid: seedId('silks-equipment'),
      reservedTime: `${day(1)}T10:00:00Z`, userId: seedId('user'), termId: seedId('live'),
      notes: 'Synthetic reservation.\nPractice transitions.' },
    { id: seedId('reservation-past'), equipmentid: seedId('hoop-equipment'),
      reservedTime: `${day(-40)}T10:00:00Z`, userId: seedId('user'), termId: seedId('ended'), notes: '' },
  ];
  const account: Prisma.AccountCreateManyInput[] = user.filter((row) => row.id !== seedId('minimal'))
    .map((row, index) => ({
      id: seedId(`credential-${index}`), accountId: row.id!, providerId: 'credential', userId: row.id!,
      password: passwordHash, accessToken: null, refreshToken: null, idToken: null,
      accessTokenExpiresAt: null, refreshTokenExpiresAt: null, scope: null, ...timestamps,
    }));
  account.push({
    id: seedId('oauth-placeholder'), accountId: 'staging-not-a-real-oauth-account',
    providerId: 'staging-disabled-provider', userId: seedId('minimal'), password: null,
    accessToken: 'not-a-valid-access-token', refreshToken: 'not-a-valid-refresh-token',
    idToken: 'not-a-valid-id-token', accessTokenExpiresAt: past, refreshTokenExpiresAt: past,
    scope: 'openid profile email', ...timestamps,
  });
  // Only expired sessions are persisted: active sessions must be obtained by signing in.
  const session: Prisma.SessionCreateManyInput[] = [
    { id: seedId('expired-session'), userId: seedId('user'), token: seedId('invalid-expired-token'),
      expiresAt: past, ipAddress: '192.0.2.1', userAgent: 'Staging fixture browser', ...timestamps },
    { id: seedId('expired-minimal-session'), userId: seedId('admin'), token: seedId('invalid-minimal-token'),
      expiresAt: past, ipAddress: null, userAgent: null, ...timestamps },
  ];
  const verification: Prisma.VerificationCreateManyInput[] = [
    { id: seedId('expired-verification'), identifier: 'staging-seed-inert-verification',
      value: 'not-a-valid-verification', expiresAt: past, ...timestamps },
    { id: seedId('pending-verification'), identifier: 'staging-seed-inert-pending',
      value: 'not-a-valid-verification', expiresAt: future, createdAt: null, updatedAt: null },
  ];
  const cart: Prisma.CartCreateManyInput[] = [
    { id: seedId('cart-user'), userId: seedId('user'), ...timestamps },
    { id: seedId('cart-empty'), userId: seedId('admin'), ...timestamps },
  ];
  const cartItem: Prisma.CartItemCreateManyInput[] = [
    { id: seedId('cart-item'), cartId: seedId('cart-user'), lineItem: 'Staging Silks',
      lineItemId: seedId('schedule-0'), quantity: 1, price: 125.50, ...timestamps },
  ];
  const openPractice: Prisma.OpenPracticeCreateManyInput[] = [
    { id: seedId('practice-once'), name: 'Staging One-Time Practice', description: null,
      startDate: day(1), startTime: '10:00', endTime: '11:00', repeatType: 'ONCE',
      repeatUntil: null, ...timestamps },
    { id: seedId('practice-weekly'), name: 'Staging Weekly Practice', description: 'Synthetic practice.',
      startDate: day(2), startTime: '18:00', endTime: '19:00', repeatType: 'WEEKLY',
      repeatUntil: day(30), ...timestamps },
  ];
  return { user, contactAddress, emergencyContact, classTeacherProfile, location, term,
    class: classes, classTermDetails, classInstance, rosterItem, termSignUp, termTeacher,
    equipment, equipmentSignup, account, session, verification, cart, cartItem, openPractice };
}

export type StagingFixtures = ReturnType<typeof buildStagingFixtures>;

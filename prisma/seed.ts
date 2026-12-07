import { PrismaClient } from '@client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter});


async function main() {
  await prisma.user.upsert({
    where: { email: 'alice@prisma.io' },
    update: {},
    create: {
      email: 'alice@prisma.io',
      firstName: 'Alice',
      lastName: 'Wonderland',
      name: 'Alice Wonderland',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'parvati@prisma.io' },
    update: {},
    create: {
      email: 'parvati@prisma.io',
      firstName: 'Parvati',
      lastName: 'Shallow',
      name: 'Parvati Shallow',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'rob@prisma.io' },
    update: {},
    create: {
      email: 'rob@prisma.io',
      firstName: 'Rob',
      lastName: 'Mariano',
      name: 'Rob Mariano',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'sandra@prisma.io' },
    update: {},
    create: {
      email: 'sandra@prisma.io',
      firstName: 'Sandra',
      lastName: 'Diaz-Twine',
      name: 'Sandra Diaz-Twine',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'kim@prisma.io' },
    update: {},
    create: {
      email: 'kim@prisma.io',
      firstName: 'Kim',
      lastName: 'Spradlin',
      name: 'Kim Spradlin',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'richard@prisma.io' },
    update: {},
    create: {
      email: 'richard@prisma.io',
      firstName: 'Richard',
      lastName: 'Hatch',
      name: 'Richard Hatch',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'rob.c@prisma.io' },
    update: {},
    create: {
      email: 'rob.c@prisma.io',
      firstName: 'Rob',
      lastName: 'Cesternino',
      name: 'Rob Cesternino',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'cirie@prisma.io' },
    update: {},
    create: {
      email: 'cirie@prisma.io',
      firstName: 'Cirie',
      lastName: 'Fields',
      name: 'Cirie Fields',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'todd@prisma.io' },
    update: {},
    create: {
      email: 'todd@prisma.io',
      firstName: 'Todd',
      lastName: 'Herzog',
      name: 'Todd Herzog',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'yul@prisma.io' },
    update: {},
    create: {
      email: 'yul@prisma.io',
      firstName: 'Yul',
      lastName: 'Kwon',
      name: 'Yul Kwon',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'tony@prisma.io' },
    update: {},
    create: {
      email: 'tony@prisma.io',
      firstName: 'Tony',
      lastName: 'Vlachos',
      name: 'Tony Vlachos',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'tom@prisma.io' },
    update: {},
    create: {
      email: 'tom@prisma.io',
      firstName: 'Tom',
      lastName: 'Westman',
      name: 'Tom Westman',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'russell@prisma.io' },
    update: {},
    create: {
      email: 'russell@prisma.io',
      firstName: 'Russell',
      lastName: 'Hantz',
      name: 'Russell Hantz',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'brian@prisma.io' },
    update: {},
    create: {
      email: 'brian@prisma.io',
      firstName: 'Brian',
      lastName: 'Heidik',
      name: 'Brian Heidik',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'tyson@prisma.io' },
    update: {},
    create: {
      email: 'tyson@prisma.io',
      firstName: 'Tyson',
      lastName: 'Apostol',
      name: 'Tyson Apostol',
      emailVerified: true,
    },
  });
  await prisma.user.upsert({
    where: { email: 'ozzy@prisma.io' },
    update: {},
    create: {
      email: 'ozzy@prisma.io',
      firstName: 'Ozzy',
      lastName: 'Lusth',
      name: 'Ozzy Lusth',
      emailVerified: true,
    },
  });
  await prisma.class.upsert({
    where: { id: '1' },
    update: {},
    create: {
      name: 'Aerial Sampler',
      description: 'This class is designed for the new student who wants to give all the favorite aerial apparatuses a try. Two weeks will be devoted to each of the following apparatuses: Fabrics, Trapeze, Lyra and Sling. No experience or physical background is necessary to take this class.'
    },
  });
  await prisma.class.upsert({
    where: { id: '2' },
    update: {},
    create: {
      name: 'Independent Study',
      description: 'Independent study is a class on an apparatus of your choosing! Available options are sling, trapeze, lyra, fabric, rope and strappy loops. On the first day we will identify the goals you have for your apparatus, then develop various skills/drills to help you achieve them! This is a great way to get personalized training to master your apparatus. Each student will need to commit to a particular apparatus for the entire session.'
    },
  });
  await prisma.class.upsert({
    where: { id: '3' },
    update: {},
    create: {
      name: 'Fabric Level 1',
      description: 'In this introductory class we will explore the gateway apparatus - the aerial fabrics. Each class consists of a warm up, conditioning/strength training, vocabulary and ending with stretching. We emphasize the importance of body position, muscle usage and incorporating the mind and body together to work smarter, not harder. But be prepared to work hard! You will leave this session amazed at what your body is capable doing. No experience necessary!'
    },
  });
  await prisma.class.upsert({
    where: { id: '4' },
    update: {},
    create: {
      name: 'Fabric Level 2',
      description: 'This class is designed for students who are newly graduates of Level 1. Each class consists of a warm up, conditioning/strength training, vocabulary and ending with stretching. We emphasize the importance of body position, muscle usage and incorporating the mind and body together to work smarter, not harder. Each student will be given skills appropriate for their level!'
    },
  });
  await prisma.class.upsert({
    where: { id: '5' },
    update: {},
    create: {
      name: 'Fabric Level 3',
      description: ''
    },
  });
  await prisma.class.upsert({
    where: { id: '6' },
    update: {},
    create: {
      name: 'Fabric Level 4',
      description: 'Focus in Level 4 is Cross Back Straddle and skills that come from it as well as conditioning inversions and Piking/Puddling/Forward Rotation Theory.'
    },
  });
  await prisma.class.upsert({
    where: { id: '7' },
    update: {},
    create: {
      name: 'Fabric 5/6',
      description: 'Students who are current members of Fabrics Level 5 and 6 are eligible to take this class!'
    },
  });
};

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })

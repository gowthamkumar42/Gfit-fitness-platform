import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';

const SOUTH_INDIAN_TRAINERS = [
  {
    name: 'Karthik Subramanian',
    email: 'karthik.trainer@gfit.com',
    title: 'Senior Strength & Powerlifting Coach',
    specialty: 'Strength & Powerlifting',
    experience: '10+ Years Exp',
    rating: 4.9,
    reviewsCount: 168,
    feeMonthlyINR: 3499,
    feeQuarterlyINR: 8999,
    skills: ['Heavy Compound Lifts', 'Hypertrophy', 'Strength Periodization', 'PR Peak Cycles'],
    bio: 'Former South Zone powerlifting medalist from Chennai. Specialized in progressive overload programming and natural strength peaking.',
    avatarBg: 'from-emerald-500 to-teal-600',
    welcomeMessage: 'Vanakkam! I am Karthik Subramanian, your Strength & Powerlifting Coach. Share your current lifts and goals — let us build real strength!',
  },
  {
    name: 'Divya Krishnan',
    email: 'divya.trainer@gfit.com',
    title: 'Fat Loss & Calisthenics Specialist',
    specialty: 'Fat Loss & Calisthenics',
    experience: '7 Years Exp',
    rating: 4.95,
    reviewsCount: 224,
    feeMonthlyINR: 2499,
    feeQuarterlyINR: 6499,
    skills: ['Metabolic Fat Loss', 'Bodyweight Calisthenics', 'HIIT Conditioning', 'Sustainable South Indian Diet'],
    bio: 'Certified transformation coach from Coimbatore helping busy professionals achieve sustainable fat loss and bodyweight mastery.',
    avatarBg: 'from-teal-500 to-emerald-600',
    welcomeMessage: 'Hi! I am Divya Krishnan, your Fat Loss & Calisthenics Coach. Ready to design a sustainable workout & meal routine for you!',
  },
  {
    name: 'Dr. Arjun Venkataraman',
    email: 'arjun.trainer@gfit.com',
    title: 'Clinical Sports Nutritionist & Rehab Coach',
    specialty: 'Clinical Sports Nutrition',
    experience: '12 Years Exp',
    rating: 4.98,
    reviewsCount: 312,
    feeMonthlyINR: 4999,
    feeQuarterlyINR: 12999,
    skills: ['Clinical Macro Planning', 'Post-Injury Rehab', 'Body Recomposition', 'Athletic Recovery'],
    bio: 'Sports medicine specialist from Bengaluru combining evidence-based clinical nutrition with injury-safe strength rehabilitation.',
    avatarBg: 'from-emerald-600 to-teal-700',
    welcomeMessage: 'Hello! I am Dr. Arjun Venkataraman. Let us optimize your macros, recovery, and injury-safe training protocol together.',
  },
  {
    name: 'Meenakshi Sundaram',
    email: 'meenakshi.trainer@gfit.com',
    title: 'Functional Mobility & Yoga Specialist',
    specialty: 'Mobility & Yoga',
    experience: '8 Years Exp',
    rating: 4.92,
    reviewsCount: 145,
    feeMonthlyINR: 1999,
    feeQuarterlyINR: 5199,
    skills: ['Joint Mobility', 'Ashtanga & Core Flow', 'Posture Correction', 'Active Recovery'],
    bio: 'Certified yoga and functional movement specialist from Madurai focused on pain-free joints, spine alignment, and core stability.',
    avatarBg: 'from-teal-600 to-emerald-500',
    welcomeMessage: 'Namaskaram! I am Meenakshi Sundaram, your Mobility & Yoga Coach. Let us improve your flexibility, posture, and core strength!',
  },
  {
    name: 'Praveen Rajagopal',
    email: 'praveen.trainer@gfit.com',
    title: 'Athletic Conditioning & Endurance Coach',
    specialty: 'Athletic Conditioning',
    experience: '9 Years Exp',
    rating: 4.89,
    reviewsCount: 134,
    feeMonthlyINR: 2999,
    feeQuarterlyINR: 7799,
    skills: ['VO2 Max Conditioning', 'Sprint & Agility', 'Marathon Prep', 'Functional Cross-Training'],
    bio: 'Former state-level track & field athlete from Kochi coaching runners, athletes, and everyday lifters to peak stamina and speed.',
    avatarBg: 'from-emerald-500 to-cyan-600',
    welcomeMessage: 'Hey! I am Praveen Rajagopal, your Athletic Conditioning Coach. Let us level up your stamina, speed, and work capacity!',
  },
];

async function seedTrainers() {
  console.log('🏋️ Seeding 5 South Indian Personal Trainers...');
  const hashedPassword = await bcrypt.hash('Trainer@123', 12);

  for (const t of SOUTH_INDIAN_TRAINERS) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {
        name: t.name,
        role: 'TRAINER',
      },
      create: {
        name: t.name,
        email: t.email,
        password: hashedPassword,
        role: 'TRAINER',
      },
    });

    await prisma.trainerProfile.upsert({
      where: { userId: user.id },
      update: {
        title: t.title,
        specialty: t.specialty,
        experience: t.experience,
        bio: t.bio,
        skills: t.skills,
        feeMonthlyINR: t.feeMonthlyINR,
        feeQuarterlyINR: t.feeQuarterlyINR,
        rating: t.rating,
        reviewsCount: t.reviewsCount,
        verified: true,
        avatarBg: t.avatarBg,
        welcomeMessage: t.welcomeMessage,
      },
      create: {
        userId: user.id,
        title: t.title,
        specialty: t.specialty,
        experience: t.experience,
        bio: t.bio,
        skills: t.skills,
        feeMonthlyINR: t.feeMonthlyINR,
        feeQuarterlyINR: t.feeQuarterlyINR,
        rating: t.rating,
        reviewsCount: t.reviewsCount,
        verified: true,
        avatarBg: t.avatarBg,
        welcomeMessage: t.welcomeMessage,
      },
    });

    console.log(`✅ Seeded trainer: ${t.name} (${t.specialty}) -> ${t.email}`);
  }

  console.log('🎉 All 5 South Indian trainers seeded successfully! Default password: Trainer@123');
}

seedTrainers()
  .catch((err) => {
    console.error('❌ Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

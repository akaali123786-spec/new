// seed-badges.ts
import { config } from 'dotenv';
import path from 'path';

// Load .env.local first (Next.js convention), then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

import { db } from '../lib/db';

const DEFAULT_BADGES = [
  {
    name: "Math Star",
    description: "Outstanding performance in mathematics",
  },
  {
    name: "Science Whiz",
    description: "Exceptional work in science subjects",
  },
  {
    name: "Reading Champion",
    description: "Demonstrating excellent reading skills and love for literature",
  },
  {
    name: "Perfect Score",
    description: "Achieved a perfect score on a test or assignment",
  },
  {
    name: "Most Improved",
    description: "Showing significant improvement in academics",
  },
  {
    name: "Homework Hero",
    description: "Consistently completing homework on time and with excellence",
  },
  {
    name: "Class Participation",
    description: "Active and meaningful participation in class discussions",
  },
  {
    name: "Creative Thinker",
    description: "Demonstrating creative and innovative problem-solving",
  },
  {
    name: "Quick Learner",
    description: "Rapidly grasping new concepts and ideas",
  },
  {
    name: "Team Player",
    description: "Excellent collaboration and teamwork skills",
  },
  {
    name: "Helping Hand",
    description: "Always willing to help classmates and teachers",
  },
  {
    name: "Perfect Attendance",
    description: "Maintaining perfect attendance record",
  },
];

async function seedBadges() {
  console.log('🏅 Seeding appreciation badges...');

  for (const badge of DEFAULT_BADGES) {
    // Check if badge already exists
    const existing = await db.badge.findFirst({
      where: {
        name: {
          equals: badge.name,
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      console.log(`  ⏭️  Badge "${badge.name}" already exists, skipping...`);
      continue;
    }

    await db.badge.create({
      data: {
        name: badge.name,
        description: badge.description,
        isActive: true,
      },
    });
    console.log(`  ✅ Created badge: ${badge.name}`);
  }

  console.log('✨ Badge seeding complete!');
}

// Run the seed function
seedBadges()
  .catch((e) => {
    console.error('❌ Error seeding badges:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });

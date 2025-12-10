// seed-dashboard.ts
import { config } from 'dotenv';
import path from 'path';

// Load .env.local first (Next.js convention), then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

import { db } from '../lib/db';

async function seedDashboard() {
  console.log('🌱 Seeding dashboard data...');

  // NOTE: Events, announcements, and timetable tables are not part of the migrated schema.
  // These sections have been commented out. Uncomment and add Prisma models if needed.
  
  /*
  // 1. Seed Events
  console.log('Seeding events...');
  await db.event.createMany({
    data: [
      {
        title: 'Science Fair',
        description: 'Annual science exhibition showcasing student projects.',
        fullDescription: 'The Annual Science Fair is one of our most anticipated events...',
        date: new Date('2024-12-15'),
        startTime: '9:00 AM',
        endTime: '4:00 PM',
        location: 'Main Hall',
        imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&h=450&fit=crop',
        tag: 'Science & Innovation',
        attendees: 245,
      },
      {
        title: 'Basketball Championship',
        description: 'Inter-school basketball tournament finals.',
        fullDescription: 'The Inter-School Basketball Championship brings together...',
        date: new Date('2024-12-20'),
        startTime: '2:00 PM',
        endTime: '6:00 PM',
        location: 'Sports Complex',
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&h=450&fit=crop',
        tag: 'Sports & Athletics',
        attendees: 180,
      },
      {
        title: 'Winter Concert',
        description: 'Annual winter music concert featuring students.',
        date: new Date('2024-12-22'),
        startTime: '7:00 PM',
        endTime: '9:00 PM',
        location: 'Auditorium',
        imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=450&fit=crop',
        tag: 'Arts & Culture',
        attendees: 320,
        registrationUrl: 'https://example.com/register/winter-concert',
      },
      {
        title: 'Charity Drive',
        description: 'Help us make a difference in our community.',
        date: new Date('2025-01-10'),
        startTime: '8:00 AM',
        endTime: '5:00 PM',
        location: 'Main Entrance',
        imageUrl: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800&h=450&fit=crop',
        tag: 'Community Service',
        attendees: 156,
      },
    ],
  });

  // 2. Seed Announcements
  console.log('Seeding announcements...');
  await db.announcement.createMany({
    data: [
      {
        senderName: 'Samantha Lusan',
        senderEmail: 'samantha@icloud.com',
        message: "Yes, they've introduced new APIs for smoother and more dynamic animations...",
        avatarUrl: 'https://i.pravatar.cc/150?img=1',
        createdAt: new Date(Date.now() - 86400000), // 1 day ago
        reactions: { '❤️': 9, '👍': 5, '🎉': 2, '🔥': 0 },
      },
      {
        senderName: 'John Doe',
        senderEmail: 'john@school.edu',
        message: 'Science Fair registration opens next week. All students are encouraged...',
        avatarUrl: 'https://i.pravatar.cc/150?img=2',
        createdAt: new Date(Date.now() - 172800000), // 2 days ago
        reactions: { '❤️': 0, '👍': 12, '🎉': 8, '🔥': 3 },
      },
      {
        senderName: 'Maria Smith',
        senderEmail: 'maria@school.edu',
        message: 'New library resources are now available. Check out our updated collection...',
        avatarUrl: 'https://i.pravatar.cc/150?img=3',
        createdAt: new Date(Date.now() - 259200000), // 3 days ago
        reactions: { '❤️': 6, '👍': 4, '🎉': 0, '🔥': 0 },
      },
    ],
  });

  // 3. Seed Timetable
  console.log('Seeding timetable...');
  await db.timetable.createMany({
    data: [
      {
        subject: "Chemistry",
        startTime: "8:00 AM",
        endTime: "9:00 AM",
        room: "Lab 302",
        teacher: "Dr. Martinez",
        dayOfWeek: 1,
      },
      {
        subject: "Mathematics",
        startTime: "9:00 AM",
        endTime: "10:30 AM",
        room: "Room 201",
        teacher: "Prof. Johnson",
        dayOfWeek: 1,
      },
      {
        subject: "Science Lab",
        startTime: "10:30 AM",
        endTime: "12:00 PM",
        room: "Lab 305",
        teacher: "Dr. Smith",
        dayOfWeek: 1,
      },
      {
        subject: "Geography",
        startTime: "1:00 PM",
        endTime: "2:00 PM",
        room: "Room 303",
        teacher: "Ms. Anderson",
        dayOfWeek: 1,
      },
      {
        subject: "English Literature",
        startTime: "2:00 PM",
        endTime: "3:00 PM",
        room: "Room 102",
        teacher: "Ms. Williams",
        dayOfWeek: 1,
      },
    ],
  });
  */

  console.log('✅ Dashboard data seeded! (Note: Events, announcements, and timetable seeding is commented out as these tables are not part of the migrated schema)');
  process.exit(0);
}

seedDashboard().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});

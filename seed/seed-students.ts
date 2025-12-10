// seed-students.ts
import { config } from 'dotenv';
import path from 'path';

// Load .env.local first (Next.js convention), then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

// Ensure DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set in environment variables');
  process.exit(1);
}

import { db } from '../lib/db';
import { ParentStatus, StaffDesignation, StaffStatus, UserRole, UserStatus, TicketStatus, TicketType, TicketPriority, TicketSubOption, FeeCategory, FeeStatus, PaymentTransactionStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

async function seedStudents() {
  console.log('🌱 Seeding academic year...');

  try {
    // Create or get Academic Year 2024-2025
    let academicYear = await db.academicYear.findFirst({
      where: { year: '2024-2025' },
    });
    if (!academicYear) {
      academicYear = await db.academicYear.create({
        data: {
          year: '2024-2025',
          startDate: new Date('2024-06-01'),
          endDate: new Date('2025-03-31'),
          isActive: true,
        },
      });
      console.log(`✅ Created academic year: ${academicYear.year}`);
    } else {
      console.log(`✅ Academic year already exists: ${academicYear.year}`);
    }

    console.log('\n🌱 Seeding grades...');

    // Create or get Grade 9
    let grade9 = await db.grade.findFirst({
      where: { name: '9th Grade' },
    });
    if (!grade9) {
      grade9 = await db.grade.create({
        data: {
          name: '9th Grade',
        },
      });
      console.log(`✅ Created grade: ${grade9.name}`);
    } else {
      console.log(`✅ Grade already exists: ${grade9.name}`);
    }

    // Create or get Grade 10
    let grade10 = await db.grade.findFirst({
      where: { name: '10th Grade' },
    });
    if (!grade10) {
      grade10 = await db.grade.create({
        data: {
          name: '10th Grade',
        },
      });
      console.log(`✅ Created grade: ${grade10.name}`);
    } else {
      console.log(`✅ Grade already exists: ${grade10.name}`);
    }

    console.log('\n🌱 Seeding grade sections...');

    // Helper function to get or create GradeSection
    async function getOrCreateGradeSection(gradeId: string, academicYearId: string, section: string) {
      let gradeSection = await db.gradeSection.findFirst({
        where: {
          gradeId,
          academicYearId,
          section,
        },
      });
      if (!gradeSection) {
        gradeSection = await db.gradeSection.create({
          data: {
            gradeId,
            academicYearId,
            section,
          },
        });
        console.log(`✅ Created grade section: ${gradeSection.section}`);
      } else {
        console.log(`✅ Grade section already exists: ${gradeSection.section}`);
      }
      return gradeSection;
    }

    // Create Grade 9 Sections
    const grade9SectionA = await getOrCreateGradeSection(grade9.id, academicYear.id, 'A');
    const grade9SectionB = await getOrCreateGradeSection(grade9.id, academicYear.id, 'B');

    // Create Grade 10 Sections
    const grade10SectionA = await getOrCreateGradeSection(grade10.id, academicYear.id, 'A');
    const grade10SectionB = await getOrCreateGradeSection(grade10.id, academicYear.id, 'B');

    console.log('\n🌱 Seeding families and students...');

    // Create the Sharma Family first (for testing siblings)
    const sharmaFamily = await db.family.create({
      data: {
        name: 'Sharma Family',
        primaryContactName: 'Rajesh Sharma',
        primaryContactPhone: '9876543211',
        primaryContactEmail: 'rajesh.sharma@example.com',
      },
    });
    console.log(`✅ Created family: ${sharmaFamily.name}`);

    // Create students in Grade 9 Section A - Rahul is the first sibling
    const student9A = await db.student.create({
      data: {
        firstName: 'Rahul',
        lastName: 'Sharma',
        admissionClass: '9',
        dateOfBirth: new Date('2010-05-15'),
        mobileNumber: '9876543210',
        gender: 'Male',
        primaryEmail: 'rahul.sharma@example.com',
        aadhaarNumber: '123456789012',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Rajesh Sharma',
        fatherEmail: 'rajesh.sharma@example.com',
        fatherPhoneNumber: '9876543211',
        motherName: 'Priya Sharma',
        motherEmail: 'priya.sharma@example.com',
        motherPhoneNumber: '9876543212',
        familyId: sharmaFamily.id, // Link to Sharma Family
      },
    });

    // Create enrollment for student 9A
    await db.studentEnrollment.create({
      data: {
        studentId: student9A.id,
        academicYearId: academicYear.id,
        gradeId: grade9.id,
        gradeSectionId: grade9SectionA.id,
        section: 'A',
        rollNumber: '9A001',
      },
    });

    // Create student in Grade 9 Section B
    const student9B = await db.student.create({
      data: {
        firstName: 'Arjun',
        lastName: 'Kumar',
        admissionClass: '9',
        dateOfBirth: new Date('2010-07-22'),
        mobileNumber: '9876543216',
        gender: 'Male',
        primaryEmail: 'arjun.kumar@example.com',
        aadhaarNumber: '123456789014',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Vikram Kumar',
        fatherEmail: 'vikram.kumar@example.com',
        fatherPhoneNumber: '9876543217',
        motherName: 'Anita Kumar',
        motherEmail: 'anita.kumar@example.com',
        motherPhoneNumber: '9876543218',
      },
    });

    // Create enrollment for student 9B
    await db.studentEnrollment.create({
      data: {
        studentId: student9B.id,
        academicYearId: academicYear.id,
        gradeId: grade9.id,
        gradeSectionId: grade9SectionB.id,
        section: 'B',
        rollNumber: '9B001',
      },
    });

    // Create student in Grade 10 Section A
    const student10A = await db.student.create({
      data: {
        firstName: 'Priya',
        lastName: 'Patel',
        admissionClass: '10',
        dateOfBirth: new Date('2009-08-20'),
        mobileNumber: '9876543213',
        gender: 'Female',
        primaryEmail: 'priya.patel@example.com',
        aadhaarNumber: '123456789013',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Amit Patel',
        fatherEmail: 'amit.patel@example.com',
        fatherPhoneNumber: '9876543214',
        motherName: 'Sneha Patel',
        motherEmail: 'sneha.patel@example.com',
        motherPhoneNumber: '9876543215',
      },
    });

    // Create enrollment for student 10A
    await db.studentEnrollment.create({
      data: {
        studentId: student10A.id,
        academicYearId: academicYear.id,
        gradeId: grade10.id,
        gradeSectionId: grade10SectionA.id,
        section: 'A',
        rollNumber: '10A001',
      },
    });

    // Create student in Grade 10 Section B
    const student10B = await db.student.create({
      data: {
        firstName: 'Sneha',
        lastName: 'Reddy',
        admissionClass: '10',
        dateOfBirth: new Date('2009-11-10'),
        mobileNumber: '9876543219',
        gender: 'Female',
        primaryEmail: 'sneha.reddy@example.com',
        aadhaarNumber: '123456789015',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Ravi Reddy',
        fatherEmail: 'ravi.reddy@example.com',
        fatherPhoneNumber: '9876543220',
        motherName: 'Lakshmi Reddy',
        motherEmail: 'lakshmi.reddy@example.com',
        motherPhoneNumber: '9876543221',
      },
    });

    // Create enrollment for student 10B
    await db.studentEnrollment.create({
      data: {
        studentId: student10B.id,
        academicYearId: academicYear.id,
        gradeId: grade10.id,
        gradeSectionId: grade10SectionB.id,
        section: 'B',
        rollNumber: '10B001',
      },
    });

    // Create additional students for more data
    // Neha Sharma is Rahul's younger sister (SIBLING TEST)
    const student9C = await db.student.create({
      data: {
        firstName: 'Neha',
        lastName: 'Sharma',
        admissionClass: '9',
        dateOfBirth: new Date('2010-09-18'),
        mobileNumber: '9876543222',
        gender: 'Female',
        primaryEmail: 'neha.sharma@example.com',
        aadhaarNumber: '123456789016',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Rajesh Sharma',
        fatherEmail: 'rajesh.sharma@example.com',
        fatherPhoneNumber: '9876543211',
        motherName: 'Priya Sharma',
        motherEmail: 'priya.sharma@example.com',
        motherPhoneNumber: '9876543212',
        familyId: sharmaFamily.id, // Link to Sharma Family - SIBLING OF RAHUL
      },
    });

    await db.studentEnrollment.create({
      data: {
        studentId: student9C.id,
        academicYearId: academicYear.id,
        gradeId: grade9.id,
        gradeSectionId: grade9SectionA.id,
        section: 'A',
        rollNumber: '9A002',
      },
    });

    const student10C = await db.student.create({
      data: {
        firstName: 'Ananya',
        lastName: 'Desai',
        admissionClass: '10',
        dateOfBirth: new Date('2009-05-25'),
        mobileNumber: '9876543225',
        gender: 'Female',
        primaryEmail: 'ananya.desai@example.com',
        aadhaarNumber: '123456789017',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Mohan Desai',
        fatherEmail: 'mohan.desai@example.com',
        fatherPhoneNumber: '9876543226',
        motherName: 'Kavita Desai',
        motherEmail: 'kavita.desai@example.com',
        motherPhoneNumber: '9876543227',
      },
    });

    await db.studentEnrollment.create({
      data: {
        studentId: student10C.id,
        academicYearId: academicYear.id,
        gradeId: grade10.id,
        gradeSectionId: grade10SectionA.id,
        section: 'A',
        rollNumber: '10A002',
      },
    });

    const student9D = await db.student.create({
      data: {
        firstName: 'Isha',
        lastName: 'Nair',
        admissionClass: '9',
        dateOfBirth: new Date('2010-09-12'),
        mobileNumber: '9876543228',
        gender: 'Female',
        primaryEmail: 'isha.nair@example.com',
        aadhaarNumber: '123456789018',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Ravi Nair',
        fatherEmail: 'ravi.nair@example.com',
        fatherPhoneNumber: '9876543229',
        motherName: 'Lakshmi Nair',
        motherEmail: 'lakshmi.nair@example.com',
        motherPhoneNumber: '9876543230',
      },
    });

    await db.studentEnrollment.create({
      data: {
        studentId: student9D.id,
        academicYearId: academicYear.id,
        gradeId: grade9.id,
        gradeSectionId: grade9SectionB.id,
        section: 'B',
        rollNumber: '9B002',
      },
    });

    const student10D = await db.student.create({
      data: {
        firstName: 'Vikram',
        lastName: 'Reddy',
        admissionClass: '10',
        dateOfBirth: new Date('2009-12-08'),
        mobileNumber: '9876543231',
        gender: 'Male',
        primaryEmail: 'vikram.reddy@example.com',
        aadhaarNumber: '123456789019',
        parentStatus: ParentStatus.Both,
        totalPaidAmount: 0,
        totalBalanceAmount: 0,
        fatherName: 'Suresh Reddy',
        fatherEmail: 'suresh.reddy@example.com',
        fatherPhoneNumber: '9876543232',
        motherName: 'Meera Reddy',
        motherEmail: 'meera.reddy@example.com',
        motherPhoneNumber: '9876543233',
      },
    });

    await db.studentEnrollment.create({
      data: {
        studentId: student10D.id,
        academicYearId: academicYear.id,
        gradeId: grade10.id,
        gradeSectionId: grade10SectionB.id,
        section: 'B',
        rollNumber: '10B002',
      },
    });

    console.log(`✅ Created student: ${student9A.firstName} ${student9A.lastName} (Grade 9 A)`);
    console.log(`✅ Created student: ${student9B.firstName} ${student9B.lastName} (Grade 9 B)`);
    console.log(`✅ Created student: ${student9C.firstName} ${student9C.lastName} (Grade 9 A) - SIBLING of Rahul`);
    console.log(`✅ Created student: ${student9D.firstName} ${student9D.lastName} (Grade 9 B)`);
    console.log(`✅ Created student: ${student10A.firstName} ${student10A.lastName} (Grade 10 A)`);
    console.log(`✅ Created student: ${student10B.firstName} ${student10B.lastName} (Grade 10 B)`);
    console.log(`✅ Created student: ${student10C.firstName} ${student10C.lastName} (Grade 10 A)`);
    console.log(`✅ Created student: ${student10D.firstName} ${student10D.lastName} (Grade 10 B)`);

    console.log('\n✅ Students seeded successfully!');
    console.log(`   - Grade 9 Section A: ${student9A.firstName} ${student9A.lastName}, ${student9C.firstName} ${student9C.lastName}`);
    console.log(`   - Grade 9 Section B: ${student9B.firstName} ${student9B.lastName}, ${student9D.firstName} ${student9D.lastName}`);
    console.log(`   - Grade 10 Section A: ${student10A.firstName} ${student10A.lastName}, ${student10C.firstName} ${student10C.lastName}`);
    console.log(`   - Grade 10 Section B: ${student10B.firstName} ${student10B.lastName}, ${student10D.firstName} ${student10D.lastName}`);
    console.log(`   - All students enrolled in Academic Year: ${academicYear.year}`);
    console.log(`   - Siblings: Rahul Sharma & Neha Sharma (Sharma Family)`);

    // Seed Drivers
    console.log('\n🌱 Seeding drivers...');
    
    const driver1 = await db.staff.create({
      data: {
        name: 'Ramesh Kumar',
        email: 'ramesh.kumar@school.com',
        phone: '9876543210',
        designation: StaffDesignation.DRIVER,
        joinDate: new Date('2020-01-15'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=driver1',
        address: '123 Main Street, Mumbai, Maharashtra 400001',
        aadharNumber: '123456789012',
      },
    });

    const driver2 = await db.staff.create({
      data: {
        name: 'Suresh Singh',
        email: 'suresh.singh@school.com',
        phone: '9876543211',
        designation: StaffDesignation.DRIVER,
        joinDate: new Date('2019-06-10'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=driver2',
        address: '456 Park Avenue, Mumbai, Maharashtra 400002',
        aadharNumber: '123456789013',
      },
    });

    console.log(`✅ Created driver: ${driver1.name}`);
    console.log(`✅ Created driver: ${driver2.name}`);

    // Seed Attendants
    console.log('\n🌱 Seeding attendants...');
    
    const attendant1 = await db.staff.create({
      data: {
        name: 'Meera Devi',
        email: 'meera.devi@school.com',
        phone: '9876543212',
        designation: StaffDesignation.ATTENDANT,
        joinDate: new Date('2021-03-20'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=attendant1',
        address: '789 Garden Road, Mumbai, Maharashtra 400003',
        aadharNumber: '123456789014',
      },
    });

    const attendant2 = await db.staff.create({
      data: {
        name: 'Sunita Sharma',
        email: 'sunita.sharma@school.com',
        phone: '9876543213',
        designation: StaffDesignation.ATTENDANT,
        joinDate: new Date('2020-08-05'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=attendant2',
        address: '321 Oak Street, Mumbai, Maharashtra 400004',
        aadharNumber: '123456789015',
      },
    });

    console.log(`✅ Created attendant: ${attendant1.name}`);
    console.log(`✅ Created attendant: ${attendant2.name}`);

    // Seed Transport Route
    console.log('\n🌱 Seeding transport route...');
    
    // Helper function to create time Date object from HH:MM string
    const createTime = (timeStr: string): Date => {
      const [hours, minutes] = timeStr.split(':').map(Number);
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      return date;
    };

    // Create Kompally Route
    const kompallyRoute = await db.transportRoute.create({
      data: {
        name: 'Kompally',
        routeNumber: '2',
        driverId: driver2.id, // Suresh Singh
        attendantId: attendant2.id, // Sunita Sharma
        vehicleNumber: 'TS-10-ER-0101',
        vehicleType: 'Bus',
        vehicleModel: '2022',
        vehicleCapacity: 40,
        status: 'ACTIVE',
        routeDirection: 'BOTH' as any, // Using string since enum might not be exported
        isStopBased: true,
        baseFee: 0,
        availableSeats: 40,
        occupiedSeats: 0,
      } as any, // Type assertion needed until Prisma Client is regenerated
    });

    // Create stops for the route
    const stops = [
      // Stop 1: Garden Housing Society
      {
        routeId: kompallyRoute.id,
        stopNumber: 1,
        stopName: 'Garden Housing Society',
        pickupTime: createTime('07:00'), // Morning pickup
        dropoffTime: createTime('14:30'), // Afternoon dropoff (02:30 PM)
        fee: 10000,
        latitude: new Prisma.Decimal(17.530369),
        longitude: new Prisma.Decimal(78.480840),
        address: 'Block-I, Garden Housing, Daredia Rd, Satyam Enclave, Kompally, Hyderabad, Telangana 500100, India',
        placeName: 'Garden Housing Society',
        isSchoolStop: false,
      },
      // Stop 2: Cineplanet
      {
        routeId: kompallyRoute.id,
        stopNumber: 2,
        stopName: 'Cineplanet',
        pickupTime: createTime('07:05'), // Morning pickup
        dropoffTime: createTime('14:25'), // Afternoon dropoff (02:25 PM)
        fee: 10000,
        latitude: new Prisma.Decimal(17.529409),
        longitude: new Prisma.Decimal(78.485791),
        address: 'lare-Abdul Kalam Block, Ruby Block, Satyam Enclave, Kompally, Domara Pocham Pally, Hyderabad, Telangana 500100, India',
        placeName: 'Asian Cineplanet Multiplex',
        isSchoolStop: false,
      },
      // Stop 3: Delite Kitchen
      {
        routeId: kompallyRoute.id,
        stopNumber: 3,
        stopName: 'Delite Kitchen',
        pickupTime: createTime('07:15'), // Morning pickup
        dropoffTime: createTime('14:15'), // Afternoon dropoff (02:15 PM)
        fee: 9600,
        latitude: new Prisma.Decimal(17.541853),
        longitude: new Prisma.Decimal(78.490856),
        address: 'Devender Colony, Kompally, Hyderabad, Telangana 500100, India',
        placeName: 'Delite kitchen',
        isSchoolStop: false,
      },
      // Stop 4: School
      {
        routeId: kompallyRoute.id,
        stopNumber: 4,
        stopName: 'School',
        pickupTime: createTime('08:00'), // Arrival time (morning)
        dropoffTime: createTime('13:30'), // Departure time (afternoon) (01:30 PM)
        fee: 0, // School stop has no fee
        latitude: new Prisma.Decimal(17.575984),
        longitude: new Prisma.Decimal(78.510698),
        address: 'BMR towers, H.no. 8-95/2, road, Devarayamjal, Hyderabad, Telangana 500078, India',
        placeName: 'Northfield International School',
        isSchoolStop: true,
      },
    ];

    await db.transportRouteStop.createMany({
      data: stops,
    });

    console.log(`✅ Created transport route: ${kompallyRoute.name} (Route #${kompallyRoute.routeNumber})`);
    console.log(`   - Driver: ${driver2.name}`);
    console.log(`   - Attendant: ${attendant2.name}`);
    console.log(`   - Vehicle: ${kompallyRoute.vehicleNumber} (${kompallyRoute.vehicleType} ${kompallyRoute.vehicleModel})`);
    console.log(`   - Capacity: ${kompallyRoute.vehicleCapacity} seats`);
    console.log(`   - Direction: Both Directions`);
    console.log(`   - Stops: 4 stops configured (3 regular stops + 1 school stop)`);
    console.log(`   - Pricing: Stop-based (fees: ₹10,000, ₹10,000, ₹9,600, ₹0 for school)`);

    // Seed Teachers
    console.log('\n🌱 Seeding teachers...');
    
    const mathTeacher = await db.staff.create({
      data: {
        name: 'Dr. Rajesh Verma',
        email: 'rajesh.verma@school.com',
        phone: '9876543222',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2018-06-01'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/math-teacher/picture/math-teacher.jpg',
        address: '101 Teacher Lane, Mumbai, Maharashtra 400010',
        aadharNumber: '123456789020',
      },
    });

    const englishTeacher = await db.staff.create({
      data: {
        name: 'Ms. Priya Nair',
        email: 'priya.nair@school.com',
        phone: '9876543223',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2019-04-15'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/english-teacher/picture/english-teacher.jpg',
        address: '102 Teacher Lane, Mumbai, Maharashtra 400011',
        aadharNumber: '123456789021',
      },
    });

    const scienceTeacher = await db.staff.create({
      data: {
        name: 'Dr. Amit Patel',
        email: 'amit.patel@school.com',
        phone: '9876543224',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2017-08-20'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/science-teacher/picture/science-teacher.jpg',
        address: '103 Teacher Lane, Mumbai, Maharashtra 400012',
        aadharNumber: '123456789022',
        biometricId: '1', // ESSL device User ID for testing
      },
    });

    const socialStudiesTeacher = await db.staff.create({
      data: {
        name: 'Mr. Vikram Singh',
        email: 'vikram.singh@school.com',
        phone: '9876543225',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2020-01-10'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/social-teacher/picture/social-teacher.jpg',
        address: '104 Teacher Lane, Mumbai, Maharashtra 400013',
        aadharNumber: '123456789023',
      },
    });

    const hindiTeacher = await db.staff.create({
      data: {
        name: 'Ms. Kavita Sharma',
        email: 'kavita.sharma@school.com',
        phone: '9876543226',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2019-07-05'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/hindi-teacher/picture/hindi-teacher.jpg',
        address: '105 Teacher Lane, Mumbai, Maharashtra 400014',
        aadharNumber: '123456789024',
      },
    });

    const computerTeacher = await db.staff.create({
      data: {
        name: 'Mr. Anil Kumar',
        email: 'anil.kumar@school.com',
        phone: '9876543227',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2021-03-01'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/computer-teacher/picture/computer-teacher.jpg',
        address: '106 Teacher Lane, Mumbai, Maharashtra 400015',
        aadharNumber: '123456789025',
      },
    });

    const peTeacher = await db.staff.create({
      data: {
        name: 'Mr. Ravi Reddy',
        email: 'ravi.reddy@school.com',
        phone: '9876543228',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2018-09-12'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'staff/pe-teacher/picture/pe-teacher.jpg',
        address: '107 Teacher Lane, Mumbai, Maharashtra 400016',
        aadharNumber: '123456789026',
      },
    });

    console.log(`✅ Created teacher: ${mathTeacher.name} (Mathematics)`);
    console.log(`✅ Created teacher: ${englishTeacher.name} (English)`);
    console.log(`✅ Created teacher: ${scienceTeacher.name} (Science)`);
    console.log(`✅ Created teacher: ${socialStudiesTeacher.name} (Social Studies)`);
    console.log(`✅ Created teacher: ${hindiTeacher.name} (Hindi)`);
    console.log(`✅ Created teacher: ${computerTeacher.name} (Computer Science)`);
    console.log(`✅ Created teacher: ${peTeacher.name} (Physical Education)`);

    // Create a dedicated teacher for LMS testing
    const lmsTeacher = await db.staff.create({
      data: {
        name: 'Ms. Sarah Johnson',
        email: 'sarah.johnson@school.com',
        phone: '9876543299',
        designation: StaffDesignation.TEACHER,
        joinDate: new Date('2020-01-15'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=lms-teacher',
        address: '108 Teacher Lane, Mumbai, Maharashtra 400017',
        aadharNumber: '123456789027',
      },
    });
    console.log(`✅ Created LMS teacher: ${lmsTeacher.name}`);

    // Seed Administrative Staff
    console.log('\n🌱 Seeding administrative staff...');
    
    const itManager = await db.staff.create({
      data: {
        name: 'John Smith',
        email: 'john.smith@school.com',
        phone: '9876543230',
        designation: StaffDesignation.IT_MANAGER,
        joinDate: new Date('2019-01-15'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=itmanager',
        address: '201 Tech Street, Mumbai, Maharashtra 400020',
        aadharNumber: '123456789030',
      },
    });

    const academicCoordinator = await db.staff.create({
      data: {
        name: 'Sarah Johnson',
        email: 'sarah.johnson@school.com',
        phone: '9876543231',
        designation: StaffDesignation.ACADEMIC_COORDINATOR,
        joinDate: new Date('2018-06-01'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=academiccoord',
        address: '202 Academic Avenue, Mumbai, Maharashtra 400021',
        aadharNumber: '123456789031',
      },
    });

    const generalIssueCoordinator = await db.staff.create({
      data: {
        name: 'Michael Chen',
        email: 'michael.chen@school.com',
        phone: '9876543232',
        designation: StaffDesignation.GENERAL_ISSUE_COORDINATOR,
        joinDate: new Date('2020-03-10'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=generalcoord',
        address: '203 General Road, Mumbai, Maharashtra 400022',
        aadharNumber: '123456789032',
      },
    });

    const studentAdvisor = await db.staff.create({
      data: {
        name: 'Emily Davis',
        email: 'emily.davis@school.com',
        phone: '9876543233',
        designation: StaffDesignation.ACADEMIC_COORDINATOR,
        joinDate: new Date('2019-08-20'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=studentadvisor',
        address: '204 Student Services Lane, Mumbai, Maharashtra 400023',
        aadharNumber: '123456789033',
      },
    });

    const adminOfficer = await db.staff.create({
      data: {
        name: 'David Wilson',
        email: 'david.wilson@school.com',
        phone: '9876543234',
        designation: StaffDesignation.ADMIN,
        joinDate: new Date('2017-04-05'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=adminofficer',
        address: '205 Admin Boulevard, Mumbai, Maharashtra 400024',
        aadharNumber: '123456789034',
        biometricId: '3', // ESSL device User ID for testing
      },
    });

    const admissionsCoordinator = await db.staff.create({
      data: {
        name: 'Lisa Anderson (Admissions)',
        email: 'lisa.anderson@school.com',
        phone: '9876543235',
        designation: StaffDesignation.ADMINISTRATIVE_COORDINATOR,
        joinDate: new Date('2018-09-12'),
        status: StaffStatus.ACTIVE,
        pictures3Key: 'https://i.pravatar.cc/150?u=admissionscoord',
        address: '206 Admissions Center, Mumbai, Maharashtra 400025',
        aadharNumber: '123456789035',
      },
    });

    console.log(`✅ Created IT Manager: ${itManager.name}`);
    console.log(`✅ Created Academic Coordinator: ${academicCoordinator.name}`);
    console.log(`✅ Created General Issue Coordinator: ${generalIssueCoordinator.name}`);
    console.log(`✅ Created Student Advisor: ${studentAdvisor.name}`);
    console.log(`✅ Created Admin Officer: ${adminOfficer.name}`);
    console.log(`✅ Created Admissions Coordinator: ${admissionsCoordinator.name}`);

    // Seed Demo Tickets
    console.log('\n🌱 Seeding demo tickets...');
    
    // Get student enrollment info for roll numbers
    const enrollment9A = await db.studentEnrollment.findFirst({
      where: {
        studentId: student9A.id,
        academicYearId: academicYear.id,
      },
      select: { rollNumber: true },
    });
    
    const enrollment9B = await db.studentEnrollment.findFirst({
      where: {
        studentId: student9B.id,
        academicYearId: academicYear.id,
      },
      select: { rollNumber: true },
    });
    
    const enrollment10A = await db.studentEnrollment.findFirst({
      where: {
        studentId: student10A.id,
        academicYearId: academicYear.id,
      },
      select: { rollNumber: true },
    });

    // Ticket 1: Open Queue - Technical Issue
    const ticket1 = await db.ticket.create({
      data: {
        title: 'Laptop Not Connecting to WiFi',
        description: 'My laptop is unable to connect to the school WiFi network. I\'ve tried restarting the device and forgetting/reconnecting to the network, but it still doesn\'t work.',
        status: TicketStatus.OPEN,
        type: TicketType.GENERAL_ISSUE,
        subOption: TicketSubOption.OTHER,
        priority: TicketPriority.HIGH,
        createdById: student9A.id,
        assignedToId: itManager.id,
      },
    });

    // Timeline for Ticket 1
    await db.ticketHistory.create({
      data: {
        ticketId: ticket1.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${student9A.firstName} ${student9A.lastName}${enrollment9A?.rollNumber ? ` (${enrollment9A.rollNumber})` : ''}. Assigned to ${itManager.name}.`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket1.id,
        status: TicketStatus.OPEN,
        description: `Ticket assigned to ${itManager.name}`,
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket1.id,
        content: 'Please check your WiFi adapter settings and ensure the network password is correct. If the issue persists, we can schedule a time to inspect the device.',
        isInternal: false,
        createdByStaffId: itManager.id,
      },
    });

    console.log(`✅ Created ticket: ${ticket1.title} (Open Queue)`);

    // Ticket 2: In Progress - Academic Issue
    const ticket2 = await db.ticket.create({
      data: {
        title: 'Grade Dispute for Mathematics Exam',
        description: 'I believe there was an error in the grading of my Mathematics mid-term exam. I\'ve reviewed my answers and compared with the answer key, and I should have received more marks.',
        status: TicketStatus.IN_PROGRESS,
        type: TicketType.ACADEMIC_ISSUE,
        subOption: TicketSubOption.GRADE_DISPUTE,
        priority: TicketPriority.MEDIUM,
        createdById: student9B.id,
        assignedToId: academicCoordinator.id,
      },
    });

    // Timeline for Ticket 2
    await db.ticketHistory.create({
      data: {
        ticketId: ticket2.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${student9B.firstName} ${student9B.lastName}${enrollment9B?.rollNumber ? ` (${enrollment9B.rollNumber})` : ''}. Assigned to ${academicCoordinator.name}.`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket2.id,
        status: TicketStatus.OPEN,
        description: `Ticket assigned to ${academicCoordinator.name}`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket2.id,
        status: TicketStatus.IN_PROGRESS,
        description: 'Status changed to In Progress',
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket2.id,
        content: 'I\'ve received your request. I will review your exam paper and compare it with the answer key. This may take 2-3 business days.',
        isInternal: false,
        createdByStaffId: academicCoordinator.id,
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket2.id,
        content: 'Thank you for the update. I have attached a copy of my exam paper for your review.',
        isInternal: false,
        createdByStudentId: student9B.id,
      },
    });

    console.log(`✅ Created ticket: ${ticket2.title} (In Progress)`);

    // Ticket 3: Resolved - Administrative Issue
    const ticket3 = await db.ticket.create({
      data: {
        title: 'ID Card Replacement Request',
        description: 'I lost my student ID card and need a replacement. I\'ve already reported it to the security office.',
        status: TicketStatus.RESOLVED,
        type: TicketType.ADMINISTRATIVE_ISSUE,
        subOption: TicketSubOption.ID_CARD_RELATED_ISSUE,
        priority: TicketPriority.LOW,
        createdById: student10A.id,
        assignedToId: adminOfficer.id,
      },
    });

    // Timeline for Ticket 3
    await db.ticketHistory.create({
      data: {
        ticketId: ticket3.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${student10A.firstName} ${student10A.lastName}${enrollment10A?.rollNumber ? ` (${enrollment10A.rollNumber})` : ''}. Assigned to ${adminOfficer.name}.`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket3.id,
        status: TicketStatus.OPEN,
        description: `Ticket assigned to ${adminOfficer.name}`,
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket3.id,
        content: 'I\'ve processed your ID card replacement request. Please visit the administration office between 9 AM and 3 PM to collect your new ID card. Bring a passport-sized photo.',
        isInternal: false,
        createdByStaffId: adminOfficer.id,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket3.id,
        status: TicketStatus.IN_PROGRESS,
        description: 'Status changed to In Progress',
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket3.id,
        content: 'Thank you! I collected my new ID card today. Everything looks good.',
        isInternal: false,
        createdByStudentId: student10A.id,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket3.id,
        status: TicketStatus.RESOLVED,
        description: 'Status changed to Resolved - ID card issued and collected by student',
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket3.id,
        content: 'Great! I\'m marking this ticket as resolved. If you need any further assistance, please don\'t hesitate to reach out.',
        isInternal: false,
        createdByStaffId: adminOfficer.id,
      },
    });

    console.log(`✅ Created ticket: ${ticket3.title} (Resolved)`);

    // Ticket 4: Open Queue - Finance Issue
    const ticket4 = await db.ticket.create({
      data: {
        title: 'Fee Payment Receipt Request',
        description: 'I need a receipt for the fee payment I made last month. I paid through online banking but didn\'t receive a receipt.',
        status: TicketStatus.OPEN,
        type: TicketType.FINANCE_ISSUE,
        subOption: TicketSubOption.RECEIPT_REQUEST,
        priority: TicketPriority.MEDIUM,
        createdById: student9A.id,
        assignedToId: null, // Unassigned
      },
    });

    // Timeline for Ticket 4
    await db.ticketHistory.create({
      data: {
        ticketId: ticket4.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${student9A.firstName} ${student9A.lastName}${enrollment9A?.rollNumber ? ` (${enrollment9A.rollNumber})` : ''}.`,
      },
    });

    console.log(`✅ Created ticket: ${ticket4.title} (Open Queue - Unassigned)`);

    // Ticket 5: In Progress - Transport Issue
    const ticket5 = await db.ticket.create({
      data: {
        title: 'Route Change Request',
        description: 'I need to change my bus route as I\'ve moved to a new address. My new address is closer to Route 5.',
        status: TicketStatus.IN_PROGRESS,
        type: TicketType.TRANSPORT_ISSUE,
        subOption: TicketSubOption.ROUTE_CHANGE_REQUEST,
        priority: TicketPriority.MEDIUM,
        createdById: student10A.id,
        assignedToId: generalIssueCoordinator.id,
      },
    });

    // Timeline for Ticket 5
    await db.ticketHistory.create({
      data: {
        ticketId: ticket5.id,
        status: TicketStatus.OPEN,
        description: `Created by Admin for ${student10A.firstName} ${student10A.lastName}${enrollment10A?.rollNumber ? ` (${enrollment10A.rollNumber})` : ''}. Assigned to ${generalIssueCoordinator.name}.`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket5.id,
        status: TicketStatus.OPEN,
        description: `Ticket assigned to ${generalIssueCoordinator.name}`,
      },
    });

    await db.ticketHistory.create({
      data: {
        ticketId: ticket5.id,
        status: TicketStatus.IN_PROGRESS,
        description: 'Status changed to In Progress - Reviewing route availability',
      },
    });

    await db.ticketComment.create({
      data: {
        ticketId: ticket5.id,
        content: 'I\'ve received your route change request. I\'m checking the availability on Route 5 and will get back to you within 2 business days.',
        isInternal: false,
        createdByStaffId: generalIssueCoordinator.id,
      },
    });

    console.log(`✅ Created ticket: ${ticket5.title} (In Progress)`);

    // Seed Subjects
    console.log('\n🌱 Seeding subjects...');
    
    // Helper function to get or create subject
    async function getOrCreateSubject(name: string, code: string) {
      let subject = await db.subject.findFirst({
        where: { name },
      });
      if (!subject) {
        subject = await db.subject.create({
          data: {
            name,
            code,
          },
        });
        console.log(`✅ Created subject: ${name}`);
      } else {
        console.log(`✅ Found existing subject: ${name}`);
      }
      return subject;
    }

    const mathSubject = await getOrCreateSubject('Mathematics', 'MATH');
    const englishSubject = await getOrCreateSubject('English', 'ENG');
    const scienceSubject = await getOrCreateSubject('Science', 'SCI');
    const socialStudiesSubject = await getOrCreateSubject('Social Studies', 'SOC');
    const hindiSubject = await getOrCreateSubject('Hindi', 'HIN');
    const computerSubject = await getOrCreateSubject('Computer Science', 'CS');
    const peSubject = await getOrCreateSubject('Physical Education', 'PE');


    // Add subjects to Grade 9 Section A
    console.log('\n🌱 Adding subjects to Grade 9 Section A...');
    
    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: mathSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: mathSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: englishSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: englishSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: scienceSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: scienceSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: socialStudiesSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: socialStudiesSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: hindiSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: hindiSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: computerSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: computerSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade9SectionA.id,
          subjectId: peSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade9SectionA.id,
        subjectId: peSubject.id,
      },
    });

    console.log('✅ Added all subjects to Grade 9 Section A');

    // Assign class teacher to Grade 9 Section A
    console.log('\n🌱 Assigning class teacher to Grade 9 Section A...');
    await db.gradeSection.update({
      where: { id: grade9SectionA.id },
      data: { classTeacherId: mathTeacher.id },
    });
    console.log(`✅ Assigned class teacher: ${mathTeacher.name}`);

    // Create Timetable for Grade 9 Section A
    console.log('\n🌱 Creating timetable for Grade 9 Section A...');
    
    // Define periods (9 periods per day including break and lunch)
    // Period 5 = Break (11:00-11:15), Period 8 = Lunch (12:45-13:30)
    const periods = [
      { number: 1, startTime: '08:00', endTime: '08:45' },
      { number: 2, startTime: '08:45', endTime: '09:30' },
      { number: 3, startTime: '09:30', endTime: '10:15' },
      { number: 4, startTime: '10:15', endTime: '11:00' },
      { number: 5, startTime: '11:00', endTime: '11:15', type: 'break' }, // Break
      { number: 6, startTime: '11:15', endTime: '12:00' },
      { number: 7, startTime: '12:00', endTime: '12:45' },
      { number: 8, startTime: '12:45', endTime: '13:30', type: 'lunch' }, // Lunch
      { number: 9, startTime: '13:30', endTime: '14:15' },
    ];

    // Define weekly schedule (Monday to Friday, no Saturday)
    // Day 1 = Monday, Day 2 = Tuesday, etc.
    // Note: Period 5 is break and Period 8 is lunch, so we skip those
    const weeklySchedule = [
      // Monday
      { day: 1, period: 1, subject: mathSubject, teacher: mathTeacher },
      { day: 1, period: 2, subject: englishSubject, teacher: englishTeacher },
      { day: 1, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 1, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      // Period 5 = Break (not saved to DB)
      { day: 1, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 1, period: 7, subject: computerSubject, teacher: computerTeacher },
      // Period 8 = Lunch (not saved to DB)
      { day: 1, period: 9, subject: peSubject, teacher: peTeacher },
      
      // Tuesday
      { day: 2, period: 1, subject: englishSubject, teacher: englishTeacher },
      { day: 2, period: 2, subject: mathSubject, teacher: mathTeacher },
      { day: 2, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 2, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      // Period 5 = Break (not saved to DB)
      { day: 2, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 2, period: 7, subject: computerSubject, teacher: computerTeacher },
      // Period 8 = Lunch (not saved to DB)
      { day: 2, period: 9, subject: mathSubject, teacher: mathTeacher },
      
      // Wednesday
      { day: 3, period: 1, subject: scienceSubject, teacher: scienceTeacher },
      { day: 3, period: 2, subject: mathSubject, teacher: mathTeacher },
      { day: 3, period: 3, subject: englishSubject, teacher: englishTeacher },
      { day: 3, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      // Period 5 = Break (not saved to DB)
      { day: 3, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 3, period: 7, subject: computerSubject, teacher: computerTeacher },
      // Period 8 = Lunch (not saved to DB)
      { day: 3, period: 9, subject: peSubject, teacher: peTeacher },
      
      // Thursday
      { day: 4, period: 1, subject: mathSubject, teacher: mathTeacher },
      { day: 4, period: 2, subject: englishSubject, teacher: englishTeacher },
      { day: 4, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 4, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      // Period 5 = Break (not saved to DB)
      { day: 4, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 4, period: 7, subject: computerSubject, teacher: computerTeacher },
      // Period 8 = Lunch (not saved to DB)
      { day: 4, period: 9, subject: mathSubject, teacher: mathTeacher },
      
      // Friday
      { day: 5, period: 1, subject: englishSubject, teacher: englishTeacher },
      { day: 5, period: 2, subject: mathSubject, teacher: mathTeacher },
      { day: 5, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 5, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      // Period 5 = Break (not saved to DB)
      { day: 5, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 5, period: 7, subject: computerSubject, teacher: computerTeacher },
      // Period 8 = Lunch (not saved to DB)
      { day: 5, period: 9, subject: peSubject, teacher: peTeacher },
    ];

    // Create timetable entries (skip break and lunch periods)
    for (const schedule of weeklySchedule) {
      const periodInfo = periods.find(p => p.number === schedule.period);
      if (!periodInfo) continue;
      
      // Skip break and lunch periods - they are not saved to the database
      if (periodInfo.type === 'break' || periodInfo.type === 'lunch') {
        continue;
      }

      await db.timetableEntry.upsert({
        where: {
          gradeSectionId_dayOfWeek_period: {
            gradeSectionId: grade9SectionA.id,
            dayOfWeek: schedule.day,
            period: schedule.period,
          },
        },
        update: {
          subjectId: schedule.subject.id,
          teacherId: schedule.teacher.id,
          startTime: periodInfo.startTime,
          endTime: periodInfo.endTime,
        },
        create: {
          gradeSectionId: grade9SectionA.id,
          subjectId: schedule.subject.id,
          dayOfWeek: schedule.day,
          period: schedule.period,
          startTime: periodInfo.startTime,
          endTime: periodInfo.endTime,
          teacherId: schedule.teacher.id,
        },
      });
    }

    console.log('✅ Created timetable for Grade 9 Section A (Monday-Friday, 7 class periods + break + lunch per day)');

    // Add subjects to Grade 10 Section A
    console.log('\n🌱 Adding subjects to Grade 10 Section A...');
    
    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: mathSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: mathSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: englishSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: englishSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: scienceSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: scienceSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: socialStudiesSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: socialStudiesSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: hindiSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: hindiSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: computerSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: computerSubject.id,
      },
    });

    await db.gradeSubject.upsert({
      where: {
        gradeSectionId_subjectId: {
          gradeSectionId: grade10SectionA.id,
          subjectId: peSubject.id,
        },
      },
      update: {},
      create: {
        gradeSectionId: grade10SectionA.id,
        subjectId: peSubject.id,
      },
    });

    console.log('✅ Added all subjects to Grade 10 Section A');

    // Assign LMS teacher to teach Mathematics and English in Grade 9 Section A and Grade 10 Section A
    console.log('\n🌱 Assigning LMS teacher to classes...');
    
    // Update specific timetable entries in Grade 9 Section A to assign LMS teacher
    // Assign Mathematics on Monday period 1
    await db.timetableEntry.update({
      where: {
        gradeSectionId_dayOfWeek_period: {
          gradeSectionId: grade9SectionA.id,
          dayOfWeek: 1,
          period: 1,
        },
      },
      data: {
        teacherId: lmsTeacher.id,
      },
    });

    // Assign Mathematics on Tuesday period 2
    await db.timetableEntry.update({
      where: {
        gradeSectionId_dayOfWeek_period: {
          gradeSectionId: grade9SectionA.id,
          dayOfWeek: 2,
          period: 2,
        },
      },
      data: {
        teacherId: lmsTeacher.id,
      },
    });

    // Assign English on Monday period 2
    await db.timetableEntry.update({
      where: {
        gradeSectionId_dayOfWeek_period: {
          gradeSectionId: grade9SectionA.id,
          dayOfWeek: 1,
          period: 2,
        },
      },
      data: {
        teacherId: lmsTeacher.id,
      },
    });

    // Assign English on Tuesday period 1
    await db.timetableEntry.update({
      where: {
        gradeSectionId_dayOfWeek_period: {
          gradeSectionId: grade9SectionA.id,
          dayOfWeek: 2,
          period: 1,
        },
      },
      data: {
        teacherId: lmsTeacher.id,
      },
    });

    // Create timetable entries for Grade 10 Section A with LMS teacher
    // Note: LMS teacher teaches Grade 9 Section A in periods 1-2, so Grade 10 Section A uses periods 3-4 to avoid overlap
    const grade10Schedule = [
      // Monday
      { day: 1, period: 1, subject: mathSubject, teacher: mathTeacher }, // Changed to avoid overlap
      { day: 1, period: 2, subject: englishSubject, teacher: englishTeacher }, // Changed to avoid overlap
      { day: 1, period: 3, subject: mathSubject, teacher: lmsTeacher }, // LMS teacher - no overlap
      { day: 1, period: 4, subject: englishSubject, teacher: lmsTeacher }, // LMS teacher - no overlap
      { day: 1, period: 6, subject: scienceSubject, teacher: scienceTeacher },
      { day: 1, period: 7, subject: hindiSubject, teacher: hindiTeacher },
      { day: 1, period: 9, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      
      // Tuesday
      { day: 2, period: 1, subject: englishSubject, teacher: englishTeacher }, // Changed to avoid overlap
      { day: 2, period: 2, subject: mathSubject, teacher: mathTeacher }, // Changed to avoid overlap
      { day: 2, period: 3, subject: englishSubject, teacher: lmsTeacher }, // LMS teacher - no overlap
      { day: 2, period: 4, subject: mathSubject, teacher: lmsTeacher }, // LMS teacher - no overlap
      { day: 2, period: 6, subject: scienceSubject, teacher: scienceTeacher },
      { day: 2, period: 7, subject: hindiSubject, teacher: hindiTeacher },
      { day: 2, period: 9, subject: computerSubject, teacher: computerTeacher },
      
      // Wednesday
      { day: 3, period: 1, subject: scienceSubject, teacher: scienceTeacher },
      { day: 3, period: 2, subject: mathSubject, teacher: lmsTeacher },
      { day: 3, period: 3, subject: englishSubject, teacher: lmsTeacher },
      { day: 3, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      { day: 3, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 3, period: 7, subject: computerSubject, teacher: computerTeacher },
      { day: 3, period: 9, subject: peSubject, teacher: peTeacher },
      
      // Thursday
      { day: 4, period: 1, subject: mathSubject, teacher: lmsTeacher },
      { day: 4, period: 2, subject: englishSubject, teacher: lmsTeacher },
      { day: 4, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 4, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      { day: 4, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 4, period: 7, subject: computerSubject, teacher: computerTeacher },
      { day: 4, period: 9, subject: mathSubject, teacher: lmsTeacher },
      
      // Friday
      { day: 5, period: 1, subject: englishSubject, teacher: lmsTeacher },
      { day: 5, period: 2, subject: mathSubject, teacher: lmsTeacher },
      { day: 5, period: 3, subject: scienceSubject, teacher: scienceTeacher },
      { day: 5, period: 4, subject: hindiSubject, teacher: hindiTeacher },
      { day: 5, period: 6, subject: socialStudiesSubject, teacher: socialStudiesTeacher },
      { day: 5, period: 7, subject: computerSubject, teacher: computerTeacher },
      { day: 5, period: 9, subject: peSubject, teacher: peTeacher },
    ];

    // Create timetable entries for Grade 10 Section A
    for (const schedule of grade10Schedule) {
      const periodInfo = periods.find(p => p.number === schedule.period);
      if (!periodInfo) continue;
      
      // Skip break and lunch periods
      if (periodInfo.type === 'break' || periodInfo.type === 'lunch') {
        continue;
      }

      await db.timetableEntry.upsert({
        where: {
          gradeSectionId_dayOfWeek_period: {
            gradeSectionId: grade10SectionA.id,
            dayOfWeek: schedule.day,
            period: schedule.period,
          },
        },
        update: {
          subjectId: schedule.subject.id,
          teacherId: schedule.teacher.id,
          startTime: periodInfo.startTime,
          endTime: periodInfo.endTime,
        },
        create: {
          gradeSectionId: grade10SectionA.id,
          subjectId: schedule.subject.id,
          dayOfWeek: schedule.day,
          period: schedule.period,
          startTime: periodInfo.startTime,
          endTime: periodInfo.endTime,
          teacherId: schedule.teacher.id,
        },
      });
    }

    console.log(`✅ Assigned LMS teacher (${lmsTeacher.name}) to:`);
    console.log(`   - Grade 9 Section A: Mathematics and English (Monday & Tuesday periods 1-2)`);
    console.log(`   - Grade 10 Section A: Mathematics and English (Monday & Tuesday periods 3-4, other days as scheduled)`);
    console.log(`   - No overlapping classes - all periods are scheduled at different times`);

    // Seed Users
    console.log('\n🌱 Seeding users...');
    
    // Create User accounts for students (linked to actual students)
    const student9AUser = await db.user.create({
      data: {
        email: student9A.primaryEmail,
        password: '123456',
        firstName: student9A.firstName,
        lastName: student9A.lastName,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        studentId: student9A.id, // Link to actual student
      },
    });
    console.log(`✅ Created student user: ${student9AUser.email} linked to ${student9A.firstName} ${student9A.lastName}`);

    const student9CUser = await db.user.create({
      data: {
        email: student9C.primaryEmail,
        password: '123456',
        firstName: student9C.firstName,
        lastName: student9C.lastName,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        studentId: student9C.id, // Link to sibling
      },
    });
    console.log(`✅ Created student user: ${student9CUser.email} linked to ${student9C.firstName} ${student9C.lastName}`);

    const student10AUser = await db.user.create({
      data: {
        email: student10A.primaryEmail,
        password: '123456',
        firstName: student10A.firstName,
        lastName: student10A.lastName,
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        studentId: student10A.id, // Link to actual student
      },
    });
    console.log(`✅ Created student user: ${student10AUser.email} linked to ${student10A.firstName} ${student10A.lastName}`);

    // Create teacher user linked to the LMS teacher staff member
    const teacherUser = await db.user.create({
      data: {
        email: 'teacher@lms.edu',
        password: '123456',
        firstName: 'Sarah',
        lastName: 'Johnson',
        role: UserRole.TEACHER,
        status: UserStatus.ACTIVE,
        staffId: lmsTeacher.id, // Link to the LMS teacher staff
      },
    });
    console.log(`✅ Created teacher user: ${teacherUser.email} (${teacherUser.role})`);

    const adminUser = await db.user.create({
      data: {
        email: 'admin@lms.edu',
        password: '123456',
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      },
    });
    console.log(`✅ Created admin user: ${adminUser.email} (${adminUser.role})`);

    // Seed Fee Structures and Fees
    console.log('\n🌱 Seeding fee structures and fees...');
    
    // Create Fee Structure for Grade 9
    let feeStructure9 = await db.feeStructure.findFirst({
      where: {
        academicYearId: academicYear.id,
        gradeId: grade9.id,
      },
    });
    
    if (!feeStructure9) {
      feeStructure9 = await db.feeStructure.create({
        data: {
          academicYearId: academicYear.id,
          gradeId: grade9.id,
        },
      });
      
      // Create fee structure categories for Grade 9
      await db.feeStructureCategory.createMany({
        data: [
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Tuition_Fee,
            amount: 60000,
            dueDate: new Date('2024-06-15'),
          },
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Admission_Fee,
            amount: 25000,
            dueDate: new Date('2024-06-01'),
          },
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Lab_Fees,
            amount: 15000,
            dueDate: new Date('2024-08-15'),
          },
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Library_Fees,
            amount: 5000,
            dueDate: new Date('2024-07-01'),
          },
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Exam_Fees,
            amount: 10000,
            dueDate: new Date('2024-10-01'),
          },
          {
            feeStructureId: feeStructure9.id,
            category: FeeCategory.Sports_Fees,
            amount: 8000,
            dueDate: new Date('2024-08-01'),
          },
        ],
      });
      console.log(`✅ Created fee structure for Grade 9`);
    } else {
      console.log(`✅ Fee structure for Grade 9 already exists`);
    }
    
    // Create Fee Structure for Grade 10
    let feeStructure10 = await db.feeStructure.findFirst({
      where: {
        academicYearId: academicYear.id,
        gradeId: grade10.id,
      },
    });
    
    if (!feeStructure10) {
      feeStructure10 = await db.feeStructure.create({
        data: {
          academicYearId: academicYear.id,
          gradeId: grade10.id,
        },
      });
      
      // Create fee structure categories for Grade 10
      await db.feeStructureCategory.createMany({
        data: [
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Tuition_Fee,
            amount: 65000,
            dueDate: new Date('2024-06-15'),
          },
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Admission_Fee,
            amount: 25000,
            dueDate: new Date('2024-06-01'),
          },
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Lab_Fees,
            amount: 18000,
            dueDate: new Date('2024-08-15'),
          },
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Library_Fees,
            amount: 5000,
            dueDate: new Date('2024-07-01'),
          },
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Exam_Fees,
            amount: 12000,
            dueDate: new Date('2024-10-01'),
          },
          {
            feeStructureId: feeStructure10.id,
            category: FeeCategory.Sports_Fees,
            amount: 8000,
            dueDate: new Date('2024-08-01'),
          },
        ],
      });
      console.log(`✅ Created fee structure for Grade 10`);
    } else {
      console.log(`✅ Fee structure for Grade 10 already exists`);
    }
    
    // Get fee structure categories
    const grade9Categories = await db.feeStructureCategory.findMany({
      where: { feeStructureId: feeStructure9.id },
    });
    
    const grade10Categories = await db.feeStructureCategory.findMany({
      where: { feeStructureId: feeStructure10.id },
    });
    
    // Create fees for students based on their grade
    const allStudents = [student9A, student9B, student9C, student9D, student10A, student10B, student10C, student10D];
    const feeTransactions: Array<{
      studentId: string;
      feeId: string;
      amount: number;
      status: PaymentTransactionStatus;
      method: string;
      transactionDate: Date;
    }> = [];
    
    for (const student of allStudents) {
      const enrollment = await db.studentEnrollment.findFirst({
        where: {
          studentId: student.id,
          academicYearId: academicYear.id,
        },
      });
      
      if (!enrollment) continue;
      
      const isGrade9 = enrollment.gradeId === grade9.id;
      const categories = isGrade9 ? grade9Categories : grade10Categories;
      
      let totalFeeAmount = 0;
      const studentFees: Array<{ id: string; category: FeeCategory; amount: number }> = [];
      
      // Create fees for this student
      for (const category of categories) {
        const fee = await db.fee.create({
          data: {
            studentId: student.id,
            academicYearId: academicYear.id,
            category: category.category,
            amount: category.amount,
            paidAmount: 0,
            status: FeeStatus.PENDING,
            dueDate: category.dueDate,
          },
        });
        
        studentFees.push({
          id: fee.id,
          category: category.category,
          amount: Number(category.amount),
        });
        
        totalFeeAmount += Number(category.amount);
      }
      
      // Determine payment scenario for each student
      // Student 9A: Fully paid (all fees paid)
      // Student 9B: Partially paid (some fees paid, some pending)
      // Student 9C: Fully paid (all fees paid, different months)
      // Student 9D: Partially paid (2 fees paid, 4 pending)
      // Student 10A: Mostly paid (one fee pending)
      // Student 10B: Overdue (some fees overdue, some paid)
      // Student 10C: Fully paid (all fees paid)
      // Student 10D: Overdue (most fees overdue)
      
      let totalPaid = 0;
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      
      if (student.id === student9A.id || student.id === student9C.id || student.id === student10C.id) {
        // Fully paid - all fees paid across different months
        for (let i = 0; i < studentFees.length; i++) {
          const fee = studentFees[i];
          const paymentMonth = Math.max(0, Math.min(i, currentMonth)); // Spread across months
          const paymentDate = new Date(currentYear, paymentMonth, 15 + i * 2);
          const method = i % 2 === 0 ? 'UPI' : 'Bank Transfer';
          
          await db.paymentTransaction.create({
            data: {
              studentId: student.id,
              academicYearId: academicYear.id,
              feeId: fee.id, // Optional: linking to specific fee for reference
              amount: fee.amount,
              status: PaymentTransactionStatus.Paid,
              method,
              transactionDate: paymentDate,
              balanceBefore: totalFeeAmount - totalPaid,
              balanceAfter: totalFeeAmount - totalPaid - fee.amount,
              remarks: `Payment for ${fee.category.replace(/_/g, ' ')}`,
            },
          });
          
          await db.fee.update({
            where: { id: fee.id },
            data: {
              paidAmount: fee.amount,
              status: FeeStatus.PAID,
            },
          });
          
          totalPaid += fee.amount;
          feeTransactions.push({
            studentId: student.id,
            feeId: fee.id,
            amount: fee.amount,
            status: PaymentTransactionStatus.Paid,
            method,
            transactionDate: paymentDate,
          });
        }
      } else if (student.id === student9B.id || student.id === student9D.id) {
        // Partially paid - first 3 fees paid (or 2 for 9D), rest pending
        const feesToPay = student.id === student9D.id ? 2 : 3;
        for (let i = 0; i < studentFees.length; i++) {
          const fee = studentFees[i];
          if (i < feesToPay) {
            // Pay first 3 fees
            const paymentMonth = Math.max(0, Math.min(i, currentMonth));
            const paymentDate = new Date(currentYear, paymentMonth, 10 + i * 3);
            
            await db.paymentTransaction.create({
              data: {
                studentId: student.id,
                academicYearId: academicYear.id,
                feeId: fee.id,
                amount: fee.amount,
                status: PaymentTransactionStatus.Paid,
                method: 'UPI',
                transactionDate: paymentDate,
                balanceBefore: totalFeeAmount - totalPaid,
                balanceAfter: totalFeeAmount - totalPaid - fee.amount,
                remarks: `Payment for ${fee.category.replace(/_/g, ' ')}`,
              },
            });
            
            await db.fee.update({
              where: { id: fee.id },
              data: {
                paidAmount: fee.amount,
                status: FeeStatus.PAID,
              },
            });
            
            totalPaid += fee.amount;
            feeTransactions.push({
              studentId: student.id,
              feeId: fee.id,
              amount: fee.amount,
              status: PaymentTransactionStatus.Paid,
              method: 'UPI',
              transactionDate: paymentDate,
            });
          }
          // Rest remain pending
        }
      } else if (student.id === student10A.id) {
        // Mostly paid - all but one fee paid
        for (let i = 0; i < studentFees.length; i++) {
          const fee = studentFees[i];
          if (i < studentFees.length - 1) {
            // Pay all but last fee
            const paymentMonth = Math.max(0, Math.min(i, currentMonth));
            const paymentDate = new Date(currentYear, paymentMonth, 5 + i * 5);
            const method = i % 3 === 0 ? 'Cash' : i % 3 === 1 ? 'UPI' : 'Credit Card';
            
            await db.paymentTransaction.create({
              data: {
                studentId: student.id,
                academicYearId: academicYear.id,
                feeId: fee.id,
                amount: fee.amount,
                status: PaymentTransactionStatus.Paid,
                method,
                transactionDate: paymentDate,
                balanceBefore: totalFeeAmount - totalPaid,
                balanceAfter: totalFeeAmount - totalPaid - fee.amount,
                remarks: `Payment for ${fee.category.replace(/_/g, ' ')}`,
              },
            });
            
            await db.fee.update({
              where: { id: fee.id },
              data: {
                paidAmount: fee.amount,
                status: FeeStatus.PAID,
              },
            });
            
            totalPaid += fee.amount;
            feeTransactions.push({
              studentId: student.id,
              feeId: fee.id,
              amount: fee.amount,
              status: PaymentTransactionStatus.Paid,
              method,
              transactionDate: paymentDate,
            });
          }
          // Last fee remains pending
        }
      } else if (student.id === student10B.id || student.id === student10D.id) {
        // Overdue scenario - some fees paid early, some overdue
        const feesToPayEarly = student.id === student10D.id ? 1 : 2;
        for (let i = 0; i < studentFees.length; i++) {
          const fee = studentFees[i];
          if (i < feesToPayEarly) {
            // Pay first 2 fees early
            const paymentDate = new Date(currentYear, 0, 20 + i * 10); // January/February
            
            await db.paymentTransaction.create({
              data: {
                studentId: student.id,
                academicYearId: academicYear.id,
                feeId: fee.id,
                amount: fee.amount,
                status: PaymentTransactionStatus.Paid,
                method: 'Bank Transfer',
                transactionDate: paymentDate,
                balanceBefore: totalFeeAmount - totalPaid,
                balanceAfter: totalFeeAmount - totalPaid - fee.amount,
                remarks: `Payment for ${fee.category.replace(/_/g, ' ')}`,
              },
            });
            
            await db.fee.update({
              where: { id: fee.id },
              data: {
                paidAmount: fee.amount,
                status: FeeStatus.PAID,
              },
            });
            
            totalPaid += fee.amount;
            feeTransactions.push({
              studentId: student.id,
              feeId: fee.id,
              amount: fee.amount,
              status: PaymentTransactionStatus.Paid,
              method: 'Bank Transfer',
              transactionDate: paymentDate,
            });
          } else if (i === 2 && student.id === student10B.id) {
            // Partial payment for third fee (only for 10B)
            const partialAmount = fee.amount * 0.5;
            const paymentDate = new Date(currentYear, 2, 15); // March
            
            await db.paymentTransaction.create({
              data: {
                studentId: student.id,
                academicYearId: academicYear.id,
                feeId: fee.id,
                amount: partialAmount,
                status: PaymentTransactionStatus.Paid,
                method: 'UPI',
                transactionDate: paymentDate,
                balanceBefore: totalFeeAmount - totalPaid,
                balanceAfter: totalFeeAmount - totalPaid - partialAmount,
                remarks: `Partial payment for ${fee.category.replace(/_/g, ' ')}`,
              },
            });
            
            await db.fee.update({
              where: { id: fee.id },
              data: {
                paidAmount: partialAmount,
                status: FeeStatus.PENDING, // Still pending due to partial payment
              },
            });
            
            totalPaid += partialAmount;
            feeTransactions.push({
              studentId: student.id,
              feeId: fee.id,
              amount: partialAmount,
              status: PaymentTransactionStatus.Paid,
              method: 'UPI',
              transactionDate: paymentDate,
            });
          }
          // Rest remain unpaid (overdue)
        }
      }
      
      // Update student balances
      const balance = totalFeeAmount - totalPaid;
      await db.student.update({
        where: { id: student.id },
        data: {
          totalPaidAmount: totalPaid,
          totalBalanceAmount: balance,
        },
      });
    }
    
    console.log(`✅ Created fees and payment transactions for all students`);
    console.log(`   - Student 9A: Fully paid (all fees cleared)`);
    console.log(`   - Student 9B: Partially paid (3 fees paid, 3 pending)`);
    console.log(`   - Student 9C: Fully paid (all fees cleared)`);
    console.log(`   - Student 9D: Partially paid (2 fees paid, 4 pending)`);
    console.log(`   - Student 10A: Mostly paid (5 fees paid, 1 pending)`);
    console.log(`   - Student 10B: Overdue (2 paid, 1 partial, 3 overdue)`);
    console.log(`   - Student 10C: Fully paid (all fees cleared)`);
    console.log(`   - Student 10D: Overdue (1 paid, 5 overdue)`);
    console.log(`   - Total transactions created: ${feeTransactions.length}`);

    // ==========================================
    // ADMISSION MANAGEMENT SEED DATA
    // ==========================================
    console.log('\n🌱 Seeding admission management data...');

    // Seed Admission Coordinators
    console.log('\n🌱 Seeding admission coordinators...');
    
    const coordinator1 = await db.admissionCoordinator.create({
      data: {
        name: 'Navami',
        email: 'navami@school.com',
        phone: '9876543250',
        isActive: true,
      },
    });

    const coordinator2 = await db.admissionCoordinator.create({
      data: {
        name: 'Rajesh Kumar',
        email: 'rajesh.kumar.coord@school.com',
        phone: '9876543251',
        isActive: true,
      },
    });

    const coordinator3 = await db.admissionCoordinator.create({
      data: {
        name: 'Priya Sharma',
        email: 'priya.sharma.coord@school.com',
        phone: '9876543252',
        isActive: true,
      },
    });

    const coordinator4 = await db.admissionCoordinator.create({
      data: {
        name: 'Amit Patel',
        email: 'amit.patel.coord@school.com',
        phone: '9876543253',
        isActive: true,
      },
    });

    const coordinator5 = await db.admissionCoordinator.create({
      data: {
        name: 'Sneha Reddy',
        email: 'sneha.reddy.coord@school.com',
        phone: '9876543254',
        isActive: true,
      },
    });

    console.log(`✅ Created ${5} admission coordinators`);

    // Seed Lead Sources
    console.log('\n🌱 Seeding lead sources...');
    
    const leadSources = await db.leadSource.createMany({
      data: [
        { name: 'Website' },
        { name: 'Referral' },
        { name: 'Walk-in' },
        { name: 'Advertisement' },
        { name: 'Social Media' },
      ],
    });

    console.log(`✅ Created ${5} lead sources`);

    // Seed Admission Classes
    console.log('\n🌱 Seeding admission classes...');
    
    const admissionClasses = await db.admissionClass.createMany({
      data: [
        { name: 'Nursery', order: 0 },
        { name: 'LKG', order: 1 },
        { name: 'UKG', order: 2 },
        { name: '1', order: 3 },
        { name: '2', order: 4 },
        { name: '3', order: 5 },
        { name: '4', order: 6 },
        { name: '5', order: 7 },
        { name: '6', order: 8 },
        { name: '7', order: 9 },
        { name: '8', order: 10 },
        { name: '9', order: 11 },
        { name: '10', order: 12 },
      ],
    });

    console.log(`✅ Created ${13} admission classes`);

    // Seed Process Steps (Workflow)
    console.log('\n🌱 Seeding admission workflow steps...');
    
    // Create or update steps with specific IDs for consistent references
    const stepEnquiry = await db.admissionProcessStep.upsert({
      where: { id: 'step_enquiry' },
      update: { name: 'Enquiry', description: 'Initial enquiry received', color: '#3b82f6', order: 0, isTerminal: false, isPositive: true },
      create: { id: 'step_enquiry', name: 'Enquiry', description: 'Initial enquiry received', color: '#3b82f6', order: 0, isTerminal: false, isPositive: true },
    });
    const stepCallMade = await db.admissionProcessStep.upsert({
      where: { id: 'step_call_made' },
      update: { name: 'Call Made', description: 'First contact call completed', color: '#8b5cf6', order: 1, isTerminal: false, isPositive: true },
      create: { id: 'step_call_made', name: 'Call Made', description: 'First contact call completed', color: '#8b5cf6', order: 1, isTerminal: false, isPositive: true },
    });
    const stepWalkinScheduled = await db.admissionProcessStep.upsert({
      where: { id: 'step_walkin_scheduled' },
      update: { name: 'Walk-in Scheduled', description: 'School visit scheduled', color: '#f59e0b', order: 2, isTerminal: false, isPositive: true },
      create: { id: 'step_walkin_scheduled', name: 'Walk-in Scheduled', description: 'School visit scheduled', color: '#f59e0b', order: 2, isTerminal: false, isPositive: true },
    });
    const stepWalkinDone = await db.admissionProcessStep.upsert({
      where: { id: 'step_walkin_done' },
      update: { name: 'Walk-in Done', description: 'Completed school visit', color: '#10b981', order: 3, isTerminal: false, isPositive: true },
      create: { id: 'step_walkin_done', name: 'Walk-in Done', description: 'Completed school visit', color: '#10b981', order: 3, isTerminal: false, isPositive: true },
    });
    const stepTestScheduled = await db.admissionProcessStep.upsert({
      where: { id: 'step_test_scheduled' },
      update: { name: 'Test Scheduled', description: 'Admission test scheduled', color: '#6366f1', order: 4, isTerminal: false, isPositive: true },
      create: { id: 'step_test_scheduled', name: 'Test Scheduled', description: 'Admission test scheduled', color: '#6366f1', order: 4, isTerminal: false, isPositive: true },
    });
    const stepTestDone = await db.admissionProcessStep.upsert({
      where: { id: 'step_test_done' },
      update: { name: 'Test Done', description: 'Completed admission test', color: '#14b8a6', order: 5, isTerminal: false, isPositive: true },
      create: { id: 'step_test_done', name: 'Test Done', description: 'Completed admission test', color: '#14b8a6', order: 5, isTerminal: false, isPositive: true },
    });
    const stepDocumentCollection = await db.admissionProcessStep.upsert({
      where: { id: 'step_document_collection' },
      update: { name: 'Document Collection', description: 'Collecting required documents', color: '#f97316', order: 6, isTerminal: false, isPositive: true },
      create: { id: 'step_document_collection', name: 'Document Collection', description: 'Collecting required documents', color: '#f97316', order: 6, isTerminal: false, isPositive: true },
    });
    const stepConfirmed = await db.admissionProcessStep.upsert({
      where: { id: 'step_confirmed' },
      update: { name: 'Confirmed', description: 'Admission confirmed', color: '#22c55e', order: 7, isTerminal: true, isPositive: true },
      create: { id: 'step_confirmed', name: 'Confirmed', description: 'Admission confirmed', color: '#22c55e', order: 7, isTerminal: true, isPositive: true },
    });
    const stepNotInterested = await db.admissionProcessStep.upsert({
      where: { id: 'step_not_interested' },
      update: { name: 'Not Interested', description: 'Lead not interested', color: '#6b7280', order: 8, isTerminal: true, isPositive: false },
      create: { id: 'step_not_interested', name: 'Not Interested', description: 'Lead not interested', color: '#6b7280', order: 8, isTerminal: true, isPositive: false },
    });
    const stepRejected = await db.admissionProcessStep.upsert({
      where: { id: 'step_rejected' },
      update: { name: 'Rejected', description: 'Application rejected', color: '#ef4444', order: 9, isTerminal: true, isPositive: false },
      create: { id: 'step_rejected', name: 'Rejected', description: 'Application rejected', color: '#ef4444', order: 9, isTerminal: true, isPositive: false },
    });

    console.log(`✅ Created 10 admission workflow steps`);

    // Seed Admission Settings
    console.log('\n🌱 Seeding admission settings...');
    await db.admissionSettings.upsert({
      where: { id: 'default' },
      update: { currentAdmissionYear: '2026-2027' },
      create: { id: 'default', currentAdmissionYear: '2026-2027' },
    });
    console.log(`✅ Set current admission year to 2026-2027`);

    // Seed Admission Leads
    console.log('\n🌱 Seeding admission leads...');
    
    // Lead 1: At Test Scheduled stage
    const lead1 = await db.admissionLead.create({
      data: {
        studentName: 'Divith',
        dateOfBirth: new Date('2019-03-15'),
        gender: 'Male',
        previousSchool: 'Little Stars Playschool',
        classAppliedFor: '1',
        fatherName: 'Ramesh Kumar',
        motherName: 'Sunitha Kumar',
        mobileNumber: '9573471246',
        alternateMobile: '9876543210',
        email: 'ramesh.kumar@email.com',
        address: '123, Green Valley Apartments, Jubilee Hills, Hyderabad - 500033',
        enquiryDate: new Date('2025-12-03'),
        admissionYear: '2026-2027',
        source: 'Website',
        currentStepId: stepTestScheduled.id,
        coordinatorId: coordinator1.id,
      },
    });

    // Add follow-ups for lead 1
    await db.admissionFollowUp.createMany({
      data: [
        {
          leadId: lead1.id,
          followUpDate: new Date('2025-12-05'),
          notes: 'Called parent. Interested in admission for next academic year. Will visit campus next week.',
          coordinatorId: coordinator1.id,
        },
        {
          leadId: lead1.id,
          followUpDate: new Date('2025-12-10'),
          notes: 'Campus visit scheduled. Parent wants to know about fee structure and transport facilities.',
          coordinatorId: coordinator1.id,
        },
      ],
    });

    // Add test marks for lead 1 (scheduled)
    await db.admissionTestMark.createMany({
      data: [
        { leadId: lead1.id, testDate: new Date('2025-12-12'), subjectName: 'English', maxMarks: 25, obtainedMarks: null },
        { leadId: lead1.id, testDate: new Date('2025-12-12'), subjectName: 'Mathematics', maxMarks: 25, obtainedMarks: null },
        { leadId: lead1.id, testDate: new Date('2025-12-12'), subjectName: 'General Knowledge', maxMarks: 25, obtainedMarks: null },
        { leadId: lead1.id, testDate: new Date('2025-12-12'), subjectName: 'Drawing', maxMarks: 25, obtainedMarks: null },
      ],
    });

    // Lead 2: Confirmed with test marks
    const lead2 = await db.admissionLead.create({
      data: {
        studentName: 'Heyansh Reddy Jetty',
        dateOfBirth: new Date('2018-08-22'),
        gender: 'Male',
        previousSchool: 'ABC International School',
        classAppliedFor: '2',
        fatherName: 'Venkat Reddy',
        motherName: 'Lakshmi Reddy',
        mobileNumber: '9494752829',
        email: 'venkat.reddy@email.com',
        address: '45, Reddy Colony, Banjara Hills, Hyderabad - 500034',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Referral',
        currentStepId: stepConfirmed.id,
        coordinatorId: coordinator1.id,
      },
    });

    // Add follow-up for lead 2
    await db.admissionFollowUp.create({
      data: {
        leadId: lead2.id,
        followUpDate: new Date('2025-12-06'),
        notes: 'Initial call. Parent is comparing with other schools. Requested prospectus.',
        coordinatorId: coordinator1.id,
      },
    });

    // Add test marks for lead 2 (completed)
    await db.admissionTestMark.createMany({
      data: [
        { leadId: lead2.id, testDate: new Date('2025-12-15'), subjectName: 'English', maxMarks: 25, obtainedMarks: 22 },
        { leadId: lead2.id, testDate: new Date('2025-12-15'), subjectName: 'Mathematics', maxMarks: 25, obtainedMarks: 24 },
        { leadId: lead2.id, testDate: new Date('2025-12-15'), subjectName: 'General Knowledge', maxMarks: 25, obtainedMarks: 20 },
        { leadId: lead2.id, testDate: new Date('2025-12-15'), subjectName: 'Drawing', maxMarks: 25, obtainedMarks: 23 },
      ],
    });

    // Lead 3: Walk-in done
    const lead3 = await db.admissionLead.create({
      data: {
        studentName: 'Narayan Yuvansh',
        dateOfBirth: new Date('2017-05-10'),
        gender: 'Male',
        classAppliedFor: '3',
        fatherName: 'Narayan Rao',
        motherName: 'Meena Narayan',
        mobileNumber: '9849799514',
        email: 'narayan.rao@email.com',
        address: '78, Lake View Road, Madhapur, Hyderabad - 500081',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Walk-in',
        currentStepId: stepWalkinDone.id,
        coordinatorId: coordinator2.id,
      },
    });

    // Lead 4: Document Collection - Waiting for documents
    const lead4 = await db.admissionLead.create({
      data: {
        studentName: 'Galipalli Atharav',
        dateOfBirth: new Date('2019-09-18'),
        gender: 'Male',
        previousSchool: 'Sunshine Playschool',
        classAppliedFor: '1',
        fatherName: 'Galipalli Venkat',
        motherName: 'Galipalli Priya',
        mobileNumber: '9492852838',
        email: 'galipalli.venkat@email.com',
        address: '234, IT Park Road, Gachibowli, Hyderabad - 500032',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Advertisement',
        currentStepId: stepDocumentCollection.id,
        coordinatorId: coordinator1.id,
      },
    });

    // Add follow-up for lead 4
    await db.admissionFollowUp.create({
      data: {
        leadId: lead4.id,
        followUpDate: new Date('2025-12-08'),
        notes: 'Parent visited school. Very interested. Requested to submit birth certificate and previous school records.',
        coordinatorId: coordinator1.id,
      },
    });

    // Lead 5: Call Made - Social media enquiry
    const lead5 = await db.admissionLead.create({
      data: {
        studentName: 'Bollipally Tejas Siddarth Reddy',
        dateOfBirth: new Date('2017-11-25'),
        gender: 'Male',
        classAppliedFor: '3',
        fatherName: 'Bollipally Srinivas',
        motherName: 'Bollipally Kavitha',
        mobileNumber: '8121511218',
        email: 'bollipally.srinivas@email.com',
        address: '56, Film Nagar, Hyderabad - 500096',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Social Media',
        currentStepId: stepCallMade.id,
        coordinatorId: coordinator3.id,
      },
    });

    // Lead 6: Enquiry - Female student
    const lead6 = await db.admissionLead.create({
      data: {
        studentName: 'Rinisha',
        dateOfBirth: new Date('2017-07-12'),
        gender: 'Female',
        classAppliedFor: '3',
        fatherName: 'Ravi Shankar',
        motherName: 'Kavitha Shankar',
        mobileNumber: '7396715288',
        email: 'ravi.shankar@email.com',
        address: '89, Officers Colony, Secunderabad - 500015',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Referral',
        currentStepId: stepEnquiry.id,
        coordinatorId: coordinator1.id,
      },
    });

    // Lead 7: Walk-in Scheduled - Another female student
    const lead7 = await db.admissionLead.create({
      data: {
        studentName: 'Mishika Agarwal',
        dateOfBirth: new Date('2017-04-30'),
        gender: 'Female',
        previousSchool: 'Delhi Public School',
        classAppliedFor: '3',
        fatherName: 'Vikram Agarwal',
        motherName: 'Pooja Agarwal',
        mobileNumber: '8125634448',
        email: 'vikram.agarwal@email.com',
        address: '12, Agarwal Nagar, Begumpet, Hyderabad - 500016',
        enquiryDate: new Date('2025-12-04'),
        admissionYear: '2026-2027',
        source: 'Website',
        currentStepId: stepWalkinScheduled.id,
        coordinatorId: coordinator1.id,
      },
    });

    console.log(`✅ Created 7 admission leads with follow-ups and test marks`);
    console.log(`   - Lead 1 (Divith): Test Scheduled with 2 follow-ups`);
    console.log(`   - Lead 2 (Heyansh): Confirmed with completed test marks (89/100)`);
    console.log(`   - Lead 3 (Narayan): Walk-in Done`);
    console.log(`   - Lead 4 (Galipalli): Document Collection, waiting for documents`);
    console.log(`   - Lead 5 (Bollipally): Call Made, social media lead`);
    console.log(`   - Lead 6 (Rinisha): Enquiry, referral lead`);
    console.log(`   - Lead 7 (Mishika): Walk-in Scheduled`);

    console.log('\n✅ All seeding completed successfully!');
    console.log(`   - 1 Academic Year (2024-2025)`);
    console.log(`   - 2 Grades (9th Grade, 10th Grade)`);
    console.log(`   - 4 Grade Sections (2 sections per grade)`);
    console.log(`   - 8 Students (4 per grade, 2 sections per grade)`);
    console.log(`   - 8 Student Enrollments (one per student)`);
    console.log(`   - 2 Drivers`);
    console.log(`   - 2 Attendants`);
    console.log(`   - 1 Transport Route (Kompally Route #2 with 4 stops)`);
    console.log(`   - 8 Teachers (7 regular + 1 LMS teacher with user account)`);
    console.log(`   - 6 Administrative Staff (IT Manager, Academic Coordinator, General Issue Coordinator, Student Advisor, Admin Officer, Admissions Coordinator)`);
    console.log(`   - 5 Demo Tickets (2 Open, 2 In Progress, 1 Resolved) with complete timelines`);
    console.log(`   - 7 Subjects`);
    console.log(`   - Grade 9 Section A: 7 subjects assigned, class teacher assigned, full timetable created`);
    console.log(`   - Grade 10 Section A: 7 subjects assigned, full timetable created with LMS teacher`);
    console.log(`   - LMS Teacher (Sarah Johnson) assigned to Mathematics and English in Grade 9 Section A and Grade 10 Section A`);
    console.log(`   - 3 Users (student, teacher linked to LMS staff, admin)`);
    console.log(`   - 5 Admission Coordinators`);
    console.log(`   - 5 Lead Sources (Website, Referral, Walk-in, Advertisement, Social Media)`);
    console.log(`   - 13 Admission Classes (Nursery to 10th)`);
    console.log(`   - 5 Admission Process Steps (Cold Call → Prospect → Walk-in → Admission Test → Confirm)`);
    console.log(`   - 7 Admission Leads with follow-ups and test marks`);
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seedStudents();


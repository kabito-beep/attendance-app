const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: '../.env' });

const User = require('../models/User');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/attendance_db';

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await User.deleteMany({});
  await Subject.deleteMany({});
  await Attendance.deleteMany({});
  console.log('🗑️  Cleared existing data');

  // Create Staff
  const staff1 = await User.create({
    name: 'Dr. Rajesh Kumar',
    email: 'staff@college.edu',
    password: 'staff123',
    role: 'staff',
    staffId: 'STF001',
    department: 'Computer Science',
    phone: '9876543210'
  });

  const staff2 = await User.create({
    name: 'Prof. Meena Sharma',
    email: 'meena@college.edu',
    password: 'staff123',
    role: 'staff',
    staffId: 'STF002',
    department: 'Computer Science',
    phone: '9876543211'
  });

  console.log('✅ Staff created');

  // Create Students
  const students = await User.insertMany([
    { name: 'Arjun Patel', email: 'arjun@student.edu', password: 'CS2021001', role: 'student', registerNumber: 'CS2021001', department: 'Computer Science', year: 3, section: 'A' },
    { name: 'Priya Nair', email: 'priya@student.edu', password: 'CS2021002', role: 'student', registerNumber: 'CS2021002', department: 'Computer Science', year: 3, section: 'A' },
    { name: 'Rahul Singh', email: 'rahul@student.edu', password: 'CS2021003', role: 'student', registerNumber: 'CS2021003', department: 'Computer Science', year: 3, section: 'A' },
    { name: 'Sneha Iyer', email: 'sneha@student.edu', password: 'CS2021004', role: 'student', registerNumber: 'CS2021004', department: 'Computer Science', year: 3, section: 'A' },
    { name: 'Mohammed Ali', email: 'ali@student.edu', password: 'CS2021005', role: 'student', registerNumber: 'CS2021005', department: 'Computer Science', year: 3, section: 'B' },
    { name: 'Divya Krishnan', email: 'divya@student.edu', password: 'CS2021006', role: 'student', registerNumber: 'CS2021006', department: 'Computer Science', year: 3, section: 'B' },
    { name: 'Karthik Rajan', email: 'karthik@student.edu', password: 'CS2021007', role: 'student', registerNumber: 'CS2021007', department: 'Computer Science', year: 3, section: 'B' },
    { name: 'Ananya Reddy', email: 'ananya@student.edu', password: 'student123', role: 'student', registerNumber: 'CS2021008', department: 'Computer Science', year: 3, section: 'A' },
  ]);

  // Also add easy login student
  const testStudent = await User.create({
    name: 'Test Student',
    email: 'student@college.edu',
    password: 'student123',
    role: 'student',
    registerNumber: 'CS2021099',
    department: 'Computer Science',
    year: 3,
    section: 'A'
  });
  students.push(testStudent);

  console.log(`✅ ${students.length} Students created`);

  // Create Subjects
  const subject1 = await Subject.create({
    subjectName: 'Data Structures & Algorithms',
    subjectCode: 'CS301',
    staffId: staff1._id,
    department: 'Computer Science',
    year: 3,
    semester: 5,
    credits: 4,
    enrolledStudents: students.map(s => s._id)
  });

  const subject2 = await Subject.create({
    subjectName: 'Database Management Systems',
    subjectCode: 'CS302',
    staffId: staff1._id,
    department: 'Computer Science',
    year: 3,
    semester: 5,
    credits: 3,
    enrolledStudents: students.map(s => s._id)
  });

  const subject3 = await Subject.create({
    subjectName: 'Computer Networks',
    subjectCode: 'CS303',
    staffId: staff2._id,
    department: 'Computer Science',
    year: 3,
    semester: 5,
    credits: 3,
    enrolledStudents: students.map(s => s._id)
  });

  const subject4 = await Subject.create({
    subjectName: 'Operating Systems',
    subjectCode: 'CS304',
    staffId: staff2._id,
    department: 'Computer Science',
    year: 3,
    semester: 5,
    credits: 4,
    enrolledStudents: students.map(s => s._id)
  });

  await User.findByIdAndUpdate(staff1._id, { subjects: [subject1._id, subject2._id] });
  await User.findByIdAndUpdate(staff2._id, { subjects: [subject3._id, subject4._id] });

  console.log('✅ Subjects created');

  // Create Attendance (last 30 days)
  const attendanceRecords = [];
  const subjects = [subject1, subject2, subject3, subject4];
  const today = new Date();

  // Define attendance rates per student (to create realistic data)
  const attendanceRates = [0.95, 0.80, 0.68, 0.72, 0.55, 0.90, 0.85, 0.70, 0.60];

  for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
    const date = new Date(today);
    date.setDate(date.getDate() - dayOffset);
    date.setHours(0, 0, 0, 0);

    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    for (const subject of subjects) {
      students.forEach((student, idx) => {
        const rate = attendanceRates[idx] || 0.75;
        const isPresent = Math.random() < rate;
        attendanceRecords.push({
          subjectId: subject._id,
          studentId: student._id,
          date,
          status: isPresent ? 'Present' : 'Absent',
          markedBy: subject.staffId
        });
      });
    }
  }

  await Attendance.insertMany(attendanceRecords);

  // Update total classes
  for (const subject of subjects) {
    const uniqueDates = await Attendance.distinct('date', { subjectId: subject._id });
    await Subject.findByIdAndUpdate(subject._id, { totalClasses: uniqueDates.length });
  }

  console.log(`✅ ${attendanceRecords.length} Attendance records created`);

  console.log('\n🎉 Database seeded successfully!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📧 TEST LOGIN CREDENTIALS:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('STAFF:');
  console.log('  Email:    staff@college.edu');
  console.log('  Password: staff123');
  console.log('');
  console.log('STUDENT:');
  console.log('  Email:    student@college.edu');
  console.log('  Password: student123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

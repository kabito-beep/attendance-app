const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/staff/dashboard
// @desc    Get staff dashboard stats
// @access  Private/Staff
router.get('/dashboard', protect, authorize('staff'), async (req, res) => {
  try {
    const subjects = await Subject.find({ staffId: req.user.id, isActive: true });
    const subjectIds = subjects.map(s => s._id);

    // Count total students across all subjects
    const totalStudentsSet = new Set();
    subjects.forEach(s => s.enrolledStudents.forEach(id => totalStudentsSet.add(id.toString())));

    // Today's attendance
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todayAttendance = await Attendance.countDocuments({
      subjectId: { $in: subjectIds },
      date: { $gte: today, $lte: todayEnd }
    });

    // This week's classes
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    const weeklyClasses = await Attendance.distinct('date', {
      subjectId: { $in: subjectIds },
      date: { $gte: weekStart }
    });

    // Recent attendance records
    const recentAttendance = await Attendance.find({ subjectId: { $in: subjectIds } })
      .populate('studentId', 'name registerNumber')
      .populate('subjectId', 'subjectName subjectCode')
      .sort({ createdAt: -1 })
      .limit(10);

    // Low attendance students (below 75%)
    const lowAttendanceStudents = await Attendance.aggregate([
      { $match: { subjectId: { $in: subjectIds } } },
      {
        $group: {
          _id: { studentId: '$studentId', subjectId: '$subjectId' },
          totalClasses: { $sum: 1 },
          presentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          percentage: {
            $multiply: [{ $divide: ['$presentCount', '$totalClasses'] }, 100]
          },
          presentCount: 1,
          totalClasses: 1
        }
      },
      { $match: { percentage: { $lt: 75 } } },
      {
        $lookup: {
          from: 'users',
          localField: '_id.studentId',
          foreignField: '_id',
          as: 'student'
        }
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id.subjectId',
          foreignField: '_id',
          as: 'subject'
        }
      },
      { $unwind: '$student' },
      { $unwind: '$subject' },
      {
        $project: {
          studentName: '$student.name',
          registerNumber: '$student.registerNumber',
          subjectName: '$subject.subjectName',
          subjectCode: '$subject.subjectCode',
          percentage: { $round: ['$percentage', 1] },
          presentCount: 1,
          totalClasses: 1
        }
      },
      { $sort: { percentage: 1 } },
      { $limit: 20 }
    ]);

    res.json({
      success: true,
      stats: {
        totalSubjects: subjects.length,
        totalStudents: totalStudentsSet.size,
        todayMarked: todayAttendance,
        weeklyClasses: weeklyClasses.length
      },
      recentAttendance,
      lowAttendanceStudents,
      subjects: subjects.map(s => ({
        id: s._id,
        subjectName: s.subjectName,
        subjectCode: s.subjectCode,
        department: s.department,
        year: s.year,
        totalStudents: s.enrolledStudents.length,
        totalClasses: s.totalClasses
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/staff/students
// @desc    Get all students (optionally filtered by department/year)
// @access  Private/Staff
router.get('/students', protect, authorize('staff'), async (req, res) => {
  try {
    const { department, year, search } = req.query;
    const query = { role: 'student', isActive: true };

    if (department) query.department = department;
    if (year) query.year = parseInt(year);
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { registerNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await User.find(query)
      .select('name email registerNumber department year section phone')
      .sort({ name: 1 });

    res.json({ success: true, students, count: students.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/staff/analytics/:subjectId
// @desc    Get detailed analytics for a subject
// @access  Private/Staff
router.get('/analytics/:subjectId', protect, authorize('staff'), async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.subjectId, staffId: req.user.id });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });

    // Attendance trend by date
    const dailyTrend = await Attendance.aggregate([
      { $match: { subjectId: subject._id } },
      {
        $group: {
          _id: '$date',
          present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
          total: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          date: '$_id',
          present: 1,
          absent: 1,
          total: 1,
          percentage: { $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1] }
        }
      }
    ]);

    // Distribution: how many students in each range
    const allStats = await Attendance.aggregate([
      { $match: { subjectId: subject._id } },
      {
        $group: {
          _id: '$studentId',
          totalClasses: { $sum: 1 },
          presentCount: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } }
        }
      },
      {
        $project: {
          percentage: {
            $round: [{ $multiply: [{ $divide: ['$presentCount', '$totalClasses'] }, 100] }, 1]
          }
        }
      }
    ]);

    const distribution = { above75: 0, between65_75: 0, below65: 0 };
    allStats.forEach(s => {
      if (s.percentage >= 75) distribution.above75++;
      else if (s.percentage >= 65) distribution.between65_75++;
      else distribution.below65++;
    });

    res.json({ success: true, subject, dailyTrend, distribution, totalStudents: allStats.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/staff/create-student
// @desc    Create a student account
// @access  Private/Staff
router.post('/create-student', protect, authorize('staff'), async (req, res) => {
  try {
    const { name, email, registerNumber, department, year, section, phone } = req.body;

    const existing = await User.findOne({ $or: [{ email }, { registerNumber }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email or register number already exists.' });
    }

    const student = await User.create({
      name,
      email,
      password: registerNumber, // Default password = register number
      role: 'student',
      registerNumber,
      department,
      year: parseInt(year),
      section,
      phone
    });

    res.status(201).json({
      success: true,
      message: 'Student created! Default password is their register number.',
      student: { id: student._id, name: student.name, email: student.email, registerNumber: student.registerNumber }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

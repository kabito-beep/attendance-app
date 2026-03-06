const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/student/dashboard
// @desc    Get student dashboard with all attendance data
// @access  Private/Student
router.get('/dashboard', protect, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get enrolled subjects
    const subjects = await Subject.find({ enrolledStudents: studentId, isActive: true })
      .populate('staffId', 'name email');

    // Get attendance stats for each subject
    const subjectStats = await Promise.all(subjects.map(async (subject) => {
      const stats = await Attendance.getStudentSubjectStats(studentId, subject._id);
      const uniqueDates = await Attendance.distinct('date', { subjectId: subject._id });
      const totalClasses = uniqueDates.length;
      const presentCount = stats.presentCount;
      const percentage = totalClasses > 0 ? parseFloat(((presentCount / totalClasses) * 100).toFixed(1)) : 0;

      const classesNeededFor75 = calculateClassesNeeded(presentCount, totalClasses, 75);
      const canMissClasses = percentage >= 75 ? Math.floor((presentCount - 0.75 * totalClasses) / 0.75) : 0;

      return {
        subject: {
          id: subject._id,
          subjectName: subject.subjectName,
          subjectCode: subject.subjectCode,
          department: subject.department,
          year: subject.year,
          staffName: subject.staffId?.name
        },
        totalClasses,
        presentCount,
        absentCount: totalClasses - presentCount,
        percentage,
        status: getAttendanceStatus(percentage),
        classesNeededFor75,
        canMissClasses,
        aiInsight: generateAIInsight(presentCount, totalClasses, percentage)
      };
    }));

    // Overall attendance
    const totalClasses = subjectStats.reduce((sum, s) => sum + s.totalClasses, 0);
    const totalPresent = subjectStats.reduce((sum, s) => sum + s.presentCount, 0);
    const overallPercentage = totalClasses > 0 ? parseFloat(((totalPresent / totalClasses) * 100).toFixed(1)) : 0;

    // AI Predictions
    const criticalSubjects = subjectStats.filter(s => s.percentage < 65);
    const warningSubjects = subjectStats.filter(s => s.percentage >= 65 && s.percentage < 75);
    const goodSubjects = subjectStats.filter(s => s.percentage >= 75);

    // Recent attendance history
    const recentHistory = await Attendance.find({ studentId })
      .populate('subjectId', 'subjectName subjectCode')
      .sort({ date: -1 })
      .limit(20);

    res.json({
      success: true,
      student: {
        name: req.user.name,
        registerNumber: req.user.registerNumber,
        department: req.user.department,
        year: req.user.year,
        section: req.user.section
      },
      overall: {
        totalClasses,
        totalPresent,
        totalAbsent: totalClasses - totalPresent,
        overallPercentage,
        status: getAttendanceStatus(overallPercentage)
      },
      subjectStats,
      summary: {
        criticalCount: criticalSubjects.length,
        warningCount: warningSubjects.length,
        goodCount: goodSubjects.length,
        totalSubjects: subjects.length
      },
      recentHistory
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/student/subject/:subjectId
// @desc    Get detailed attendance for a subject
// @access  Private/Student
router.get('/subject/:subjectId', protect, authorize('student'), async (req, res) => {
  try {
    const studentId = req.user.id;

    const records = await Attendance.find({ studentId, subjectId: req.params.subjectId })
      .populate('subjectId', 'subjectName subjectCode staffId')
      .sort({ date: -1 });

    const subject = await Subject.findById(req.params.subjectId).populate('staffId', 'name email');
    const uniqueDates = await Attendance.distinct('date', { subjectId: req.params.subjectId });
    const totalClasses = uniqueDates.length;
    const presentCount = records.filter(r => r.status === 'Present').length;
    const percentage = totalClasses > 0 ? parseFloat(((presentCount / totalClasses) * 100).toFixed(1)) : 0;

    res.json({
      success: true,
      subject,
      records,
      stats: {
        totalClasses,
        presentCount,
        absentCount: totalClasses - presentCount,
        percentage,
        status: getAttendanceStatus(percentage),
        classesNeededFor75: calculateClassesNeeded(presentCount, totalClasses, 75),
        aiInsight: generateAIInsight(presentCount, totalClasses, percentage)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Helper functions
function calculateClassesNeeded(present, total, targetPercent) {
  if (total === 0) return 0;
  const currentPercent = (present / total) * 100;
  if (currentPercent >= targetPercent) return 0;
  const x = Math.ceil(((targetPercent / 100) * total - present) / (1 - targetPercent / 100));
  return x > 0 ? x : 0;
}

function getAttendanceStatus(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 65) return 'warning';
  return 'danger';
}

function generateAIInsight(present, total, percentage) {
  if (total === 0) return { type: 'info', message: 'No classes have been conducted yet.', prediction: null };

  const needed = calculateClassesNeeded(present, total, 75);
  const trend = percentage >= 75
    ? 'positive'
    : percentage >= 65
    ? 'neutral'
    : 'negative';

  if (percentage >= 75) {
    const canMiss = Math.floor((present - 0.75 * total) / 0.75);
    return {
      type: 'success',
      trend,
      message: `Excellent! You can miss up to ${canMiss} more class(es) and still maintain 75%.`,
      prediction: `Keep attending regularly to maintain your good attendance record.`,
      riskLevel: 'low'
    };
  } else if (percentage >= 65) {
    return {
      type: 'warning',
      trend,
      message: `⚠️ You need to attend the next ${needed} consecutive class(es) to reach 75%.`,
      prediction: `If you miss any more classes, you risk falling into the critical zone.`,
      riskLevel: 'medium'
    };
  } else {
    return {
      type: 'danger',
      trend,
      message: `🚨 Critical! You must attend ${needed} more class(es) to reach 75%. Contact your advisor.`,
      prediction: `At your current rate, you may be debarred from exams. Attend all remaining classes.`,
      riskLevel: 'high'
    };
  }
}

module.exports = router;

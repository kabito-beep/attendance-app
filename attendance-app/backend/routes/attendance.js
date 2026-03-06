const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');

const upload = multer({ dest: 'uploads/csv/' });

// @route   POST /api/attendance/mark
// @desc    Mark attendance for a class session
// @access  Private/Staff
router.post('/mark', protect, authorize('staff'), async (req, res) => {
  try {
    const { subjectId, date, attendanceData, session } = req.body;
    // attendanceData: [{ studentId, status, remarks }]

    if (!subjectId || !date || !attendanceData || !Array.isArray(attendanceData)) {
      return res.status(400).json({ success: false, message: 'Invalid attendance data.' });
    }

    const subject = await Subject.findOne({ _id: subjectId, staffId: req.user.id });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found or access denied.' });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const operations = attendanceData.map(({ studentId, status, remarks }) => ({
      updateOne: {
        filter: { subjectId, studentId, date: attendanceDate },
        update: {
          $set: {
            subjectId,
            studentId,
            date: attendanceDate,
            status: status || 'Absent',
            markedBy: req.user.id,
            remarks: remarks || '',
            session: session || 'Morning'
          }
        },
        upsert: true
      }
    }));

    await Attendance.bulkWrite(operations);

    // Update subject's total class count
    const uniqueDates = await Attendance.distinct('date', { subjectId });
    await Subject.findByIdAndUpdate(subjectId, { totalClasses: uniqueDates.length });

    res.json({
      success: true,
      message: `Attendance marked for ${attendanceData.length} students on ${new Date(date).toDateString()}`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/attendance/subject/:subjectId
// @desc    Get all attendance records for a subject
// @access  Private/Staff
router.get('/subject/:subjectId', protect, authorize('staff'), async (req, res) => {
  try {
    const { date, studentId } = req.query;
    const query = { subjectId: req.params.subjectId };

    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const d2 = new Date(d);
      d2.setHours(23, 59, 59, 999);
      query.date = { $gte: d, $lte: d2 };
    }
    if (studentId) query.studentId = studentId;

    const records = await Attendance.find(query)
      .populate('studentId', 'name registerNumber email department year')
      .sort({ date: -1, 'studentId.name': 1 });

    // Get unique dates for this subject
    const dates = await Attendance.distinct('date', { subjectId: req.params.subjectId });

    res.json({ success: true, records, totalDates: dates.length, dates: dates.sort((a, b) => new Date(b) - new Date(a)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/attendance/:id
// @desc    Edit a single attendance record
// @access  Private/Staff
router.put('/:id', protect, authorize('staff'), async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      { status, remarks, markedBy: req.user.id },
      { new: true }
    );
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    res.json({ success: true, message: 'Attendance updated!', record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/attendance/summary/:subjectId
// @desc    Get attendance summary for all students in a subject
// @access  Private/Staff
router.get('/summary/:subjectId', protect, authorize('staff'), async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.subjectId)
      .populate('enrolledStudents', 'name registerNumber email department year section');

    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    const uniqueDates = await Attendance.distinct('date', { subjectId: req.params.subjectId });
    const totalClasses = uniqueDates.length;

    const summaryData = await Attendance.aggregate([
      { $match: { subjectId: subject._id } },
      {
        $group: {
          _id: '$studentId',
          presentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
          },
          absentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] }
          },
          totalMarked: { $sum: 1 }
        }
      }
    ]);

    const summaryMap = {};
    summaryData.forEach(s => { summaryMap[s._id.toString()] = s; });

    const studentSummary = subject.enrolledStudents.map(student => {
      const stats = summaryMap[student._id.toString()] || { presentCount: 0, absentCount: 0, totalMarked: 0 };
      const percentage = totalClasses > 0 ? ((stats.presentCount / totalClasses) * 100).toFixed(1) : 0;
      const classesNeededFor75 = calculateClassesNeeded(stats.presentCount, totalClasses, 75);
      return {
        student: { id: student._id, name: student.name, registerNumber: student.registerNumber, year: student.year, section: student.section },
        presentCount: stats.presentCount,
        absentCount: totalClasses - stats.presentCount,
        totalClasses,
        percentage: parseFloat(percentage),
        status: getAttendanceStatus(parseFloat(percentage)),
        classesNeededFor75,
        aiWarning: generateAIWarning(stats.presentCount, totalClasses, parseFloat(percentage))
      };
    });

    res.json({ success: true, subject, totalClasses, studentSummary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/attendance/dates/:subjectId
// @desc    Get attendance for a specific date to populate edit form
// @access  Private/Staff
router.get('/dates/:subjectId', protect, authorize('staff'), async (req, res) => {
  try {
    const { date } = req.query;
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const d2 = new Date(d);
    d2.setHours(23, 59, 59, 999);

    const records = await Attendance.find({
      subjectId: req.params.subjectId,
      date: { $gte: d, $lte: d2 }
    }).populate('studentId', 'name registerNumber');

    res.json({ success: true, records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/attendance/upload-csv/:subjectId
// @desc    Upload attendance via CSV
// @access  Private/Staff
router.post('/upload-csv/:subjectId', protect, authorize('staff'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const results = [];
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        try {
          const operations = [];
          for (const row of results) {
            const student = await User.findOne({
              $or: [
                { registerNumber: row.registerNumber },
                { email: row.email }
              ]
            });
            if (student && row.date && row.status) {
              const date = new Date(row.date);
              date.setHours(0, 0, 0, 0);
              operations.push({
                updateOne: {
                  filter: { subjectId: req.params.subjectId, studentId: student._id, date },
                  update: {
                    $set: {
                      subjectId: req.params.subjectId,
                      studentId: student._id,
                      date,
                      status: row.status || 'Absent',
                      markedBy: req.user.id
                    }
                  },
                  upsert: true
                }
              });
            }
          }
          if (operations.length > 0) {
            await Attendance.bulkWrite(operations);
          }
          fs.unlinkSync(req.file.path);
          res.json({ success: true, message: `${operations.length} attendance records imported.` });
        } catch (err) {
          res.status(500).json({ success: false, message: err.message });
        }
      });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Helper functions
function calculateClassesNeeded(present, total, targetPercent) {
  // How many consecutive classes must a student attend to reach targetPercent?
  if (total === 0) return 0;
  const currentPercent = (present / total) * 100;
  if (currentPercent >= targetPercent) return 0;
  // (present + x) / (total + x) >= targetPercent/100
  // present + x >= (targetPercent/100) * (total + x)
  // present + x >= (targetPercent/100)*total + (targetPercent/100)*x
  // x - (targetPercent/100)*x >= (targetPercent/100)*total - present
  // x(1 - targetPercent/100) >= (targetPercent/100)*total - present
  // x >= [(targetPercent/100)*total - present] / [1 - targetPercent/100]
  const x = Math.ceil(((targetPercent / 100) * total - present) / (1 - targetPercent / 100));
  return x > 0 ? x : 0;
}

function getAttendanceStatus(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 65) return 'warning';
  return 'danger';
}

function generateAIWarning(present, total, percentage) {
  if (total === 0) return null;
  const needed = calculateClassesNeeded(present, total, 75);
  if (percentage >= 75) {
    const canMiss = Math.floor((present - 0.75 * total) / 0.75);
    return { type: 'success', message: `Great! You can afford to miss ${canMiss} more class(es) and still maintain 75%.` };
  } else if (percentage >= 65) {
    return { type: 'warning', message: `You must attend the next ${needed} consecutive class(es) to reach 75% attendance. Don't skip any!` };
  } else {
    return { type: 'danger', message: `Critical! You need to attend ${needed} more class(es) to reach 75%. Immediate action required.` };
  }
}

module.exports = router;

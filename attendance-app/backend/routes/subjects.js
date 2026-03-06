const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/subjects
// @desc    Get all subjects (staff gets their own, student gets enrolled)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    let subjects;
    if (req.user.role === 'staff') {
      subjects = await Subject.find({ staffId: req.user.id, isActive: true })
        .populate('enrolledStudents', 'name registerNumber email')
        .sort({ createdAt: -1 });
    } else {
      subjects = await Subject.find({ enrolledStudents: req.user.id, isActive: true })
        .populate('staffId', 'name email')
        .sort({ subjectName: 1 });
    }
    res.json({ success: true, subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/subjects
// @desc    Create a new subject
// @access  Private/Staff
router.post('/', protect, authorize('staff'), async (req, res) => {
  try {
    const { subjectName, subjectCode, department, year, semester, credits, description } = req.body;

    const existing = await Subject.findOne({ subjectCode: subjectCode.toUpperCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Subject code already exists.' });
    }

    const subject = await Subject.create({
      subjectName,
      subjectCode: subjectCode.toUpperCase(),
      staffId: req.user.id,
      department,
      year: parseInt(year),
      semester,
      credits,
      description
    });

    // Add subject to staff's list
    await User.findByIdAndUpdate(req.user.id, { $addToSet: { subjects: subject._id } });

    res.status(201).json({ success: true, message: 'Subject created successfully!', subject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/subjects/:id
// @desc    Update a subject
// @access  Private/Staff
router.put('/:id', protect, authorize('staff'), async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, staffId: req.user.id });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found or access denied.' });
    }

    const { subjectName, department, year, semester, credits, description } = req.body;
    const updates = { subjectName, department, year, semester, credits, description };

    const updated = await Subject.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.json({ success: true, message: 'Subject updated!', subject: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/subjects/:id
// @desc    Delete a subject
// @access  Private/Staff
router.delete('/:id', protect, authorize('staff'), async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, staffId: req.user.id });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }
    await Subject.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Subject deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/subjects/:id/enroll
// @desc    Enroll students in a subject
// @access  Private/Staff
router.post('/:id/enroll', protect, authorize('staff'), async (req, res) => {
  try {
    const { studentIds } = req.body;
    const subject = await Subject.findOne({ _id: req.params.id, staffId: req.user.id });
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found.' });
    }

    await Subject.findByIdAndUpdate(req.params.id, {
      $addToSet: { enrolledStudents: { $each: studentIds } }
    });

    res.json({ success: true, message: 'Students enrolled successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/subjects/:id/enroll/:studentId
// @desc    Remove student from subject
// @access  Private/Staff
router.delete('/:id/enroll/:studentId', protect, authorize('staff'), async (req, res) => {
  try {
    await Subject.findByIdAndUpdate(req.params.id, {
      $pull: { enrolledStudents: req.params.studentId }
    });
    res.json({ success: true, message: 'Student removed from subject.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/subjects/:id/stats
// @desc    Get attendance stats for a subject
// @access  Private/Staff
router.get('/:id/stats', protect, authorize('staff'), async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id).populate('enrolledStudents', 'name registerNumber');

    const stats = await Attendance.aggregate([
      { $match: { subjectId: subject._id } },
      {
        $group: {
          _id: '$studentId',
          totalClasses: { $sum: 1 },
          presentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
          }
        }
      }
    ]);

    const totalClasses = await Attendance.distinct('date', { subjectId: subject._id });

    res.json({
      success: true,
      subject,
      totalClassesHeld: totalClasses.length,
      studentStats: stats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

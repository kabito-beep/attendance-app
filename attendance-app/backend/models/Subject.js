const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  subjectName: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    maxlength: [100, 'Subject name cannot exceed 100 characters']
  },
  subjectCode: {
    type: String,
    required: [true, 'Subject code is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    required: true,
    trim: true
  },
  year: {
    type: Number,
    required: true,
    min: 1,
    max: 4
  },
  semester: {
    type: Number,
    min: 1,
    max: 8
  },
  credits: {
    type: Number,
    default: 3
  },
  description: {
    type: String,
    trim: true
  },
  // Students enrolled in this subject
  enrolledStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  totalClasses: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Virtual for attendance summary
subjectSchema.virtual('attendanceSummary', {
  ref: 'Attendance',
  localField: '_id',
  foreignField: 'subjectId'
});

module.exports = mongoose.model('Subject', subjectSchema);

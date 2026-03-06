const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Present', 'Absent', 'Late'],
    required: true,
    default: 'Absent'
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  remarks: {
    type: String,
    trim: true,
    maxlength: 200
  },
  session: {
    type: String,
    enum: ['Morning', 'Afternoon', 'Evening'],
    default: 'Morning'
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate attendance entries
attendanceSchema.index({ subjectId: 1, studentId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ studentId: 1, subjectId: 1 });
attendanceSchema.index({ subjectId: 1, date: 1 });

// Static method to get attendance stats for a student in a subject
attendanceSchema.statics.getStudentSubjectStats = async function(studentId, subjectId) {
  const stats = await this.aggregate([
    { $match: { studentId: new mongoose.Types.ObjectId(studentId), subjectId: new mongoose.Types.ObjectId(subjectId) } },
    {
      $group: {
        _id: null,
        totalClasses: { $sum: 1 },
        presentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
        },
        absentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] }
        },
        lateCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] }
        }
      }
    }
  ]);
  return stats[0] || { totalClasses: 0, presentCount: 0, absentCount: 0, lateCount: 0 };
};

// Static method to get overall student stats
attendanceSchema.statics.getStudentOverallStats = async function(studentId) {
  return await this.aggregate([
    { $match: { studentId: new mongoose.Types.ObjectId(studentId) } },
    {
      $group: {
        _id: '$subjectId',
        totalClasses: { $sum: 1 },
        presentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
        }
      }
    },
    {
      $lookup: {
        from: 'subjects',
        localField: '_id',
        foreignField: '_id',
        as: 'subject'
      }
    },
    { $unwind: '$subject' },
    {
      $project: {
        subjectName: '$subject.subjectName',
        subjectCode: '$subject.subjectCode',
        totalClasses: 1,
        presentCount: 1,
        percentage: {
          $round: [{ $multiply: [{ $divide: ['$presentCount', '$totalClasses'] }, 100] }, 1]
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Attendance', attendanceSchema);

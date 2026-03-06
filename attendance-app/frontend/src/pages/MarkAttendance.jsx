import { useState, useEffect } from 'react';
import { Check, X, Save, Users, Calendar, ChevronDown, CheckSquare, Square } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function MarkAttendance() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingRecords, setExistingRecords] = useState([]);

  useEffect(() => {
    api.get('/subjects').then(res => setSubjects(res.data.subjects));
  }, []);

  useEffect(() => {
    if (!selectedSubject) return;
    const subject = subjects.find(s => s._id === selectedSubject);
    if (subject?.enrolledStudents) {
      setStudents(subject.enrolledStudents);
      // Initialize attendance as Present
      const init = {};
      subject.enrolledStudents.forEach(s => { init[s._id] = 'Present'; });
      setAttendance(init);
    }
  }, [selectedSubject, subjects]);

  // Load existing attendance when date/subject changes
  useEffect(() => {
    if (!selectedSubject || !selectedDate) return;
    api.get(`/attendance/dates/${selectedSubject}?date=${selectedDate}`)
      .then(res => {
        const existing = res.data.records;
        setExistingRecords(existing);
        if (existing.length > 0) {
          const map = {};
          existing.forEach(r => { map[r.studentId._id] = r.status; });
          setAttendance(prev => ({ ...prev, ...map }));
          toast(`Loaded existing attendance for ${format(new Date(selectedDate), 'MMM d')}`, { icon: 'ℹ️' });
        }
      })
      .catch(() => {});
  }, [selectedSubject, selectedDate]);

  const toggleAttendance = (studentId) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: prev[studentId] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const markAll = (status) => {
    const updated = {};
    students.forEach(s => { updated[s._id] = status; });
    setAttendance(updated);
  };

  const handleSave = async () => {
    if (!selectedSubject || !selectedDate) {
      toast.error('Please select subject and date');
      return;
    }
    if (students.length === 0) {
      toast.error('No students found for this subject');
      return;
    }
    setSaving(true);
    try {
      const attendanceData = students.map(s => ({
        studentId: s._id,
        status: attendance[s._id] || 'Absent'
      }));
      await api.post('/attendance/mark', {
        subjectId: selectedSubject,
        date: selectedDate,
        attendanceData
      });
      const presentCount = attendanceData.filter(a => a.status === 'Present').length;
      toast.success(`✅ Attendance saved! ${presentCount}/${students.length} present`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const presentCount = Object.values(attendance).filter(v => v === 'Present').length;
  const absentCount = Object.values(attendance).filter(v => v === 'Absent').length;
  const presentPercent = students.length > 0 ? Math.round((presentCount / students.length) * 100) : 0;

  const selectedSubjectData = subjects.find(s => s._id === selectedSubject);

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Mark Attendance</h1>
          <p className="text-slate-500 mt-1">Select subject and date to mark attendance</p>
        </div>
        {existingRecords.length > 0 && (
          <span className="bg-amber-100 text-amber-700 text-sm px-3 py-1.5 rounded-xl font-medium border border-amber-200">
            ✏️ Editing existing record
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="card p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Select Subject</label>
            <div className="relative">
              <select
                className="select-field pr-10"
                value={selectedSubject}
                onChange={e => setSelectedSubject(e.target.value)}
              >
                <option value="">— Choose a subject —</option>
                {subjects.map(s => (
                  <option key={s._id} value={s._id}>{s.subjectCode} — {s.subjectName}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="label">Select Date</label>
            <input
              type="date"
              className="input-field"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              max={format(new Date(), 'yyyy-MM-dd')}
            />
          </div>
        </div>

        {selectedSubjectData && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs bg-primary-50 text-primary-600 px-2.5 py-1 rounded-md font-medium">{selectedSubjectData.subjectCode}</span>
            <span className="text-sm text-slate-600">{selectedSubjectData.subjectName}</span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-sm text-slate-500"><Users size={14} /> {students.length} students</span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-sm text-slate-500"><Calendar size={14} /> {format(new Date(selectedDate), 'MMMM d, yyyy')}</span>
          </div>
        )}
      </div>

      {students.length > 0 && (
        <>
          {/* Stats banner */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card p-4 text-center">
              <p className="text-2xl font-display font-bold text-emerald-600">{presentCount}</p>
              <p className="text-sm text-slate-500 mt-0.5">Present</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-display font-bold text-red-500">{absentCount}</p>
              <p className="text-sm text-slate-500 mt-0.5">Absent</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-display font-bold text-primary-600">{presentPercent}%</p>
              <p className="text-sm text-slate-500 mt-0.5">Attendance</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="card p-4 mb-6">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-slate-500">Class attendance rate</span>
              <span className="font-semibold text-slate-700">{presentPercent}%</span>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${presentPercent >= 75 ? 'bg-emerald-400' : presentPercent >= 65 ? 'bg-amber-400' : 'bg-red-400'}`}
                style={{ width: `${presentPercent}%` }}
              />
            </div>
          </div>

          {/* Bulk actions */}
          <div className="flex flex-wrap gap-3 mb-4">
            <button onClick={() => markAll('Present')} className="btn-secondary text-sm">
              <CheckSquare size={16} className="text-emerald-500" /> Mark All Present
            </button>
            <button onClick={() => markAll('Absent')} className="btn-secondary text-sm">
              <Square size={16} className="text-red-400" /> Mark All Absent
            </button>
            <button onClick={handleSave} disabled={saving} className="btn-primary text-sm ml-auto">
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
              Save Attendance
            </button>
          </div>

          {/* Student list */}
          <div className="card overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
              <Users size={16} className="text-slate-500" />
              <span className="font-semibold text-slate-700">Student List</span>
              <span className="ml-auto text-xs text-slate-400">{students.length} students</span>
            </div>
            <div className="divide-y divide-slate-50">
              {students.map((student, idx) => {
                const isPresent = attendance[student._id] === 'Present';
                return (
                  <div
                    key={student._id}
                    onClick={() => toggleAttendance(student._id)}
                    className={`flex items-center gap-4 px-6 py-4 cursor-pointer transition-all duration-150 hover:bg-slate-50/80 ${isPresent ? '' : 'bg-red-50/30'}`}
                  >
                    <span className="text-sm text-slate-400 w-7 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-violet-400 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">{student.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">{student.name}</p>
                      <p className="text-xs text-slate-400">{student.registerNumber} • {student.email}</p>
                    </div>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 ${
                      isPresent ? 'bg-emerald-500 shadow-sm' : 'bg-slate-200'
                    }`}>
                      {isPresent
                        ? <Check size={18} className="text-white" />
                        : <X size={18} className="text-slate-400" />
                      }
                    </div>
                    <span className={`w-16 text-center text-xs font-semibold px-2 py-1 rounded-lg ${
                      isPresent ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
                    }`}>
                      {isPresent ? 'Present' : 'Absent'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Footer save button */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={16} />}
                Save Attendance
              </button>
            </div>
          </div>
        </>
      )}

      {/* Empty state */}
      {!selectedSubject && (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ClipboardIcon />
          </div>
          <h3 className="font-display font-semibold text-slate-800 text-lg mb-2">Select a Subject</h3>
          <p className="text-slate-400 text-sm">Choose a subject above to start marking attendance</p>
        </div>
      )}

      {selectedSubject && students.length === 0 && !loading && (
        <div className="card p-12 text-center">
          <Users size={40} className="mx-auto mb-3 text-slate-300" />
          <p className="text-slate-500">No students enrolled in this subject yet.</p>
          <p className="text-slate-400 text-sm mt-1">Go to Subjects to enroll students.</p>
        </div>
      )}
    </div>
  );
}

const ClipboardIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
  </svg>
);

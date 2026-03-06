import { useState, useEffect } from 'react';
import { Plus, BookOpen, Users, Trash2, Eye, X, Search, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ subjectName: '', subjectCode: '', department: 'Computer Science', year: '3', semester: '5', credits: '3', description: '' });

  const fetchSubjects = () => {
    api.get('/subjects').then(res => setSubjects(res.data.subjects)).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSubjects();
    api.get('/staff/students').then(res => setAllStudents(res.data.students));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/subjects', form);
      toast.success('Subject created!');
      setShowModal(false);
      setForm({ subjectName: '', subjectCode: '', department: 'Computer Science', year: '3', semester: '5', credits: '3', description: '' });
      fetchSubjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create subject');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this subject? All attendance data will be preserved.')) return;
    try {
      await api.delete(`/subjects/${id}`);
      toast.success('Subject deleted');
      fetchSubjects();
    } catch { toast.error('Failed to delete'); }
  };

  const handleEnroll = async (subjectId, studentIds) => {
    try {
      await api.post(`/subjects/${subjectId}/enroll`, { studentIds });
      toast.success('Students enrolled!');
      fetchSubjects();
      setShowEnrollModal(null);
    } catch { toast.error('Failed to enroll'); }
  };

  const departments = ['Computer Science', 'Electronics', 'Mechanical', 'Civil', 'Mathematics', 'Physics'];

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Subjects</h1>
          <p className="text-slate-500 mt-1">{subjects.length} subject{subjects.length !== 1 ? 's' : ''} managed</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus size={18} /> Create Subject
        </button>
      </div>

      {/* Search */}
      <div className="card p-4 mb-6 flex items-center gap-3">
        <Search size={18} className="text-slate-400" />
        <input
          type="text"
          placeholder="Search subjects..."
          className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Subjects grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-slate-200 rounded-2xl animate-pulse" />)}
        </div>
      ) : subjects.length === 0 ? (
        <div className="card p-16 text-center">
          <BookOpen size={48} className="mx-auto mb-4 text-slate-200" />
          <h3 className="font-display font-semibold text-slate-700 text-lg mb-2">No subjects yet</h3>
          <p className="text-slate-400 text-sm mb-6">Create your first subject to get started</p>
          <button onClick={() => setShowModal(true)} className="btn-primary mx-auto">
            <Plus size={16} /> Create Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects
            .filter(s => !search || s.subjectName.toLowerCase().includes(search.toLowerCase()) || s.subjectCode.toLowerCase().includes(search.toLowerCase()))
            .map(subject => (
              <SubjectCard
                key={subject._id}
                subject={subject}
                onDelete={() => handleDelete(subject._id)}
                onEnroll={() => setShowEnrollModal(subject)}
              />
            ))}
        </div>
      )}

      {/* Create Subject Modal */}
      {showModal && (
        <Modal title="Create New Subject" onClose={() => setShowModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Subject Name *</label>
                <input className="input-field" placeholder="Data Structures & Algorithms" value={form.subjectName}
                  onChange={e => setForm(f => ({ ...f, subjectName: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Subject Code *</label>
                <input className="input-field font-mono uppercase" placeholder="CS301" value={form.subjectCode}
                  onChange={e => setForm(f => ({ ...f, subjectCode: e.target.value.toUpperCase() }))} required />
              </div>
              <div>
                <label className="label">Credits</label>
                <select className="select-field" value={form.credits} onChange={e => setForm(f => ({ ...f, credits: e.target.value }))}>
                  {[1,2,3,4,5].map(c => <option key={c} value={c}>{c} Credits</option>)}
                </select>
              </div>
              <div>
                <label className="label">Department *</label>
                <select className="select-field" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Year *</label>
                <select className="select-field" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))}>
                  {[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Semester</label>
                <select className="select-field" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value }))}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Description</label>
                <textarea className="input-field resize-none" rows={2} placeholder="Optional description..."
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" className="btn-primary flex-1"><Plus size={16} /> Create</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Enroll Students Modal */}
      {showEnrollModal && (
        <EnrollModal
          subject={showEnrollModal}
          allStudents={allStudents}
          onClose={() => setShowEnrollModal(null)}
          onEnroll={handleEnroll}
        />
      )}
    </div>
  );
}

function SubjectCard({ subject, onDelete, onEnroll }) {
  const colors = ['from-primary-500 to-violet-500', 'from-emerald-500 to-teal-500', 'from-amber-500 to-orange-500', 'from-rose-500 to-pink-500'];
  const color = colors[subject.subjectCode?.charCodeAt(2) % colors.length] || colors[0];

  return (
    <div className="card card-hover overflow-hidden">
      <div className={`h-2 bg-gradient-to-r ${color}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md font-medium">{subject.subjectCode}</span>
            <h3 className="font-display font-bold text-slate-800 text-base mt-2 leading-snug">{subject.subjectName}</h3>
          </div>
        </div>
        <div className="space-y-1.5 mb-4">
          <p className="text-sm text-slate-500">{subject.department} • Year {subject.year}</p>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1 text-slate-600"><Users size={13} /> {subject.enrolledStudents?.length || 0} students</span>
            <span className="text-slate-400">{subject.totalClasses || 0} classes held</span>
          </div>
        </div>
        <div className="flex gap-2 pt-3 border-t border-slate-100">
          <Link to={`/staff/summary/${subject._id}`} className="btn-secondary text-xs py-1.5 px-3 flex-1">
            <Eye size={13} /> Summary
          </Link>
          <button onClick={onEnroll} className="btn-secondary text-xs py-1.5 px-3 flex-1">
            <UserPlus size={13} /> Enroll
          </button>
          <button onClick={onDelete} className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function EnrollModal({ subject, allStudents, onClose, onEnroll }) {
  const [selected, setSelected] = useState(new Set(subject.enrolledStudents?.map(s => s._id || s) || []));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = allStudents.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.registerNumber?.includes(search)
  );

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    await onEnroll(subject._id, [...selected]);
    setSaving(false);
  };

  return (
    <Modal title={`Enroll Students — ${subject.subjectCode}`} onClose={onClose} wide>
      <div className="mb-3">
        <input className="input-field" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <p className="text-xs text-slate-400 mb-2">{selected.size} selected</p>
      <div className="max-h-72 overflow-y-auto scrollbar-thin space-y-1">
        {filtered.map(student => (
          <label key={student._id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer">
            <input type="checkbox" checked={selected.has(student._id)} onChange={() => toggle(student._id)}
              className="w-4 h-4 accent-primary-600 rounded" />
            <div className="w-7 h-7 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-primary-600 text-xs font-bold">{student.name[0]}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700">{student.name}</p>
              <p className="text-xs text-slate-400">{student.registerNumber} • Year {student.year}</p>
            </div>
          </label>
        ))}
        {filtered.length === 0 && <p className="text-center text-slate-400 py-4 text-sm">No students found</p>}
      </div>
      <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100">
        <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
          Save Enrollment
        </button>
      </div>
    </Modal>
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl shadow-xl w-full ${wide ? 'max-w-lg' : 'max-w-md'} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h3 className="font-display font-bold text-slate-800 text-lg">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

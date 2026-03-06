import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, ClipboardCheck, TrendingUp, AlertTriangle, ArrowRight, Calendar } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/staff/dashboard')
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton />;

  const { stats, subjects, lowAttendanceStudents, recentAttendance } = data || {};

  const statCards = [
    { label: 'Total Subjects', value: stats?.totalSubjects || 0, icon: BookOpen, color: 'bg-primary-500', bg: 'bg-primary-50', text: 'text-primary-600' },
    { label: 'Enrolled Students', value: stats?.totalStudents || 0, icon: Users, color: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-600' },
    { label: 'Today\'s Records', value: stats?.todayMarked || 0, icon: ClipboardCheck, color: 'bg-violet-500', bg: 'bg-violet-50', text: 'text-violet-600' },
    { label: 'Classes This Week', value: stats?.weeklyClasses || 0, icon: TrendingUp, color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-600' },
  ];

  // Chart data for subjects
  const chartData = subjects?.map(s => ({
    name: s.subjectCode,
    students: s.totalStudents,
    classes: s.totalClasses
  })) || [];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">
            {format(new Date(), 'EEEE, MMMM d, yyyy')} — Good {getGreeting()}!
          </p>
        </div>
        <Link to="/staff/mark-attendance" className="btn-primary">
          <ClipboardCheck size={18} />
          Mark Attendance
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {statCards.map(({ label, value, icon: Icon, bg, text }) => (
          <div key={label} className="stat-card">
            <div className={`w-12 h-12 ${bg} rounded-2xl flex items-center justify-center flex-shrink-0`}>
              <Icon size={22} className={text} />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-slate-900">{value}</p>
              <p className="text-slate-500 text-sm mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Subjects chart */}
        <div className="xl:col-span-2 card p-6">
          <h2 className="font-display font-semibold text-slate-800 text-lg mb-1">Subject Overview</h2>
          <p className="text-slate-400 text-sm mb-5">Students enrolled per subject</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '10px', color: '#f8fafc', fontSize: '13px' }}
                cursor={{ fill: '#f1f5f9' }}
              />
              <Bar dataKey="students" name="Students" radius={[6, 6, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={['#6366f1', '#8b5cf6', '#06b6d4', '#10b981'][i % 4]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Low attendance alert */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-red-500" />
            <h2 className="font-display font-semibold text-slate-800">Low Attendance</h2>
          </div>
          <p className="text-slate-400 text-sm mb-4">Students below 75%</p>
          {lowAttendanceStudents?.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <div className="text-4xl mb-2">🎉</div>
              <p className="text-sm">All students above 75%!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin">
              {lowAttendanceStudents?.slice(0, 10).map((item, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 border border-red-100">
                  <div className="min-w-0 mr-2">
                    <p className="text-xs font-semibold text-slate-700 truncate">{item.studentName}</p>
                    <p className="text-xs text-slate-400">{item.subjectCode} • {item.registerNumber}</p>
                  </div>
                  <span className="badge-danger flex-shrink-0">{item.percentage}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subjects + Recent attendance */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Subjects */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-slate-800 text-lg">My Subjects</h2>
            <Link to="/staff/subjects" className="text-primary-600 text-sm font-medium hover:text-primary-700 flex items-center gap-1">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {subjects?.length === 0 ? (
              <div className="text-center py-6 text-slate-400">
                <BookOpen size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No subjects yet. <Link to="/staff/subjects" className="text-primary-600">Create one!</Link></p>
              </div>
            ) : subjects?.map(s => (
              <Link key={s.id} to={`/staff/summary/${s.id}`}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all group"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-primary-600 bg-primary-50 px-2 py-0.5 rounded-md font-medium">{s.subjectCode}</span>
                  </div>
                  <p className="font-semibold text-slate-800 mt-1 text-sm">{s.subjectName}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{s.totalStudents} students • {s.totalClasses} classes</p>
                </div>
                <ArrowRight size={16} className="text-slate-300 group-hover:text-primary-500 transition-colors" />
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar size={18} className="text-slate-500" />
            <h2 className="font-display font-semibold text-slate-800 text-lg">Recent Activity</h2>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin">
            {recentAttendance?.length === 0 ? (
              <p className="text-center text-slate-400 text-sm py-6">No attendance marked yet</p>
            ) : recentAttendance?.map((rec, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${rec.status === 'Present' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{rec.studentId?.name}</p>
                  <p className="text-xs text-slate-400">{rec.subjectId?.subjectCode} • {format(new Date(rec.date), 'MMM d, yyyy')}</p>
                </div>
                <span className={rec.status === 'Present' ? 'badge-good' : 'badge-danger'}>{rec.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
}

function LoadingSkeleton() {
  return (
    <div className="page-container animate-pulse">
      <div className="h-8 bg-slate-200 rounded-xl w-48 mb-8" />
      <div className="grid grid-cols-4 gap-5 mb-8">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 h-72 bg-slate-200 rounded-2xl" />
        <div className="h-72 bg-slate-200 rounded-2xl" />
      </div>
    </div>
  );
}

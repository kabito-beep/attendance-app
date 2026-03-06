import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, AlertTriangle, TrendingUp, CheckCircle, XCircle, ChevronRight, Brain } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/student/dashboard')
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton />;

  const { overall, subjectStats, summary, recentHistory } = data || {};

  const overallColor = overall?.overallPercentage >= 75 ? '#10b981' : overall?.overallPercentage >= 65 ? '#f59e0b' : '#ef4444';

  const pieData = [
    { name: 'Present', value: overall?.totalPresent || 0, color: '#6366f1' },
    { name: 'Absent', value: overall?.totalAbsent || 0, color: '#e2e8f0' },
  ];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-slate-900">My Attendance</h1>
        <p className="text-slate-500 mt-1">{user?.registerNumber} • {user?.department} • Year {user?.year}</p>
      </div>

      {/* Critical warnings */}
      {summary?.criticalCount > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
          <AlertTriangle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-700 text-sm">Critical Attendance Alert!</p>
            <p className="text-red-600 text-sm mt-0.5">
              You have {summary.criticalCount} subject{summary.criticalCount > 1 ? 's' : ''} with attendance below 65%.
              Immediate action required to avoid exam debarment.
            </p>
          </div>
        </div>
      )}

      {/* Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Overall attendance donut */}
        <div className="card p-6 flex flex-col items-center">
          <h2 className="font-display font-semibold text-slate-800 mb-4 self-start">Overall Attendance</h2>
          <div className="relative w-36 h-36">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={60} startAngle={90} endAngle={-270} dataKey="value" paddingAngle={2}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold" style={{ color: overallColor }}>
                {overall?.overallPercentage || 0}%
              </span>
              <span className="text-xs text-slate-400">Overall</span>
            </div>
          </div>
          <div className="w-full mt-4 grid grid-cols-2 gap-3">
            <div className="text-center p-2.5 bg-primary-50 rounded-xl">
              <p className="font-bold text-primary-700 text-lg">{overall?.totalPresent || 0}</p>
              <p className="text-xs text-primary-500">Present</p>
            </div>
            <div className="text-center p-2.5 bg-slate-100 rounded-xl">
              <p className="font-bold text-slate-700 text-lg">{overall?.totalAbsent || 0}</p>
              <p className="text-xs text-slate-500">Absent</p>
            </div>
          </div>
        </div>

        {/* Status summary */}
        <div className="card p-6">
          <h2 className="font-display font-semibold text-slate-800 mb-4">Subject Status</h2>
          <div className="space-y-3">
            <StatusRow icon="✅" label="Good Standing (≥75%)" count={summary?.goodCount || 0} color="emerald" />
            <StatusRow icon="⚠️" label="Warning (65–75%)" count={summary?.warningCount || 0} color="amber" />
            <StatusRow icon="🚨" label="Critical (<65%)" count={summary?.criticalCount || 0} color="red" />
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Total Subjects</span>
              <span className="font-bold text-slate-800">{summary?.totalSubjects || 0}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-slate-500">Total Classes</span>
              <span className="font-bold text-slate-800">{overall?.totalClasses || 0}</span>
            </div>
          </div>
        </div>

        {/* AI Assistant */}
        <div className="card p-6 bg-gradient-to-br from-primary-50 to-violet-50 border-primary-100">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-primary-600 rounded-xl flex items-center justify-center">
              <Brain size={16} className="text-white" />
            </div>
            <h2 className="font-display font-semibold text-slate-800">AI Assistant</h2>
          </div>
          <div className="space-y-3">
            {subjectStats?.filter(s => s.aiInsight?.type !== 'success' && s.aiInsight?.type !== 'info').slice(0, 3).map(s => (
              <div key={s.subject.id} className={`p-3 rounded-xl text-xs leading-relaxed ${
                s.aiInsight?.type === 'danger' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
              }`}>
                <p className="font-semibold mb-0.5">{s.subject.subjectCode}</p>
                {s.aiInsight?.message}
              </div>
            ))}
            {!subjectStats?.some(s => s.aiInsight?.type === 'warning' || s.aiInsight?.type === 'danger') && (
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl text-xs leading-relaxed">
                <p className="font-semibold mb-0.5">Great job! 🎉</p>
                All subjects are in good standing. Keep it up!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subject cards */}
      <h2 className="font-display font-bold text-slate-800 text-xl mb-4">Subject-wise Attendance</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        {subjectStats?.map(s => (
          <SubjectCard key={s.subject.id} data={s} />
        ))}
        {subjectStats?.length === 0 && (
          <div className="col-span-2 card p-12 text-center">
            <BookOpen size={40} className="mx-auto mb-3 text-slate-200" />
            <p className="text-slate-500">You are not enrolled in any subjects yet.</p>
          </div>
        )}
      </div>

      {/* Recent history */}
      {recentHistory?.length > 0 && (
        <div className="card p-6">
          <h2 className="font-display font-semibold text-slate-800 text-lg mb-4">Recent Attendance History</h2>
          <div className="space-y-1">
            {recentHistory.slice(0, 10).map((rec, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 border-b border-slate-50 last:border-0">
                {rec.status === 'Present'
                  ? <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
                  : <XCircle size={16} className="text-red-400 flex-shrink-0" />
                }
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{rec.subjectId?.subjectName || 'Unknown'}</p>
                  <p className="text-xs text-slate-400">{rec.subjectId?.subjectCode} • {new Date(rec.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</p>
                </div>
                <span className={rec.status === 'Present' ? 'badge-good' : 'badge-danger'}>{rec.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SubjectCard({ data }) {
  const { subject, totalClasses, presentCount, absentCount, percentage, status, classesNeededFor75, canMissClasses, aiInsight } = data;

  const statusConfig = {
    good: { color: 'text-emerald-600', bar: 'bg-emerald-400', badge: 'badge-good', label: '✅ Good' },
    warning: { color: 'text-amber-600', bar: 'bg-amber-400', badge: 'badge-warning', label: '⚠️ Warning' },
    danger: { color: 'text-red-600', bar: 'bg-red-400', badge: 'badge-danger', label: '🚨 Critical' },
  };

  const cfg = statusConfig[status] || statusConfig.good;

  return (
    <Link to={`/student/subject/${subject.id}`} className="card card-hover p-5 block">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">{subject.subjectCode}</span>
            <span className={cfg.badge}>{cfg.label}</span>
          </div>
          <h3 className="font-display font-bold text-slate-800 text-base leading-snug">{subject.subjectName}</h3>
          <p className="text-slate-400 text-xs mt-0.5">{subject.staffName || 'Staff'}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className={`font-display font-bold text-2xl ${cfg.color}`}>{percentage}%</p>
          <p className="text-xs text-slate-400">{presentCount}/{totalClasses}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
        <div className={`h-full rounded-full ${cfg.bar} transition-all`} style={{ width: `${Math.min(percentage, 100)}%` }} />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex gap-3">
          <span className="text-emerald-600 font-medium">P: {presentCount}</span>
          <span className="text-red-500 font-medium">A: {absentCount}</span>
          <span>Total: {totalClasses}</span>
        </div>
        <ChevronRight size={14} className="text-slate-300" />
      </div>

      {/* AI insight snippet */}
      {aiInsight && (
        <div className={`mt-3 p-2.5 rounded-xl text-xs leading-relaxed ${
          aiInsight.type === 'success' ? 'bg-emerald-50 text-emerald-700' :
          aiInsight.type === 'warning' ? 'bg-amber-50 text-amber-700' :
          'bg-red-50 text-red-700'
        }`}>
          {aiInsight.message}
        </div>
      )}
    </Link>
  );
}

function StatusRow({ icon, label, count, color }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-base">{icon}</span>
        <span className="text-sm text-slate-600">{label}</span>
      </div>
      <span className={`font-bold text-${color}-600 text-lg`}>{count}</span>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="page-container animate-pulse">
      <div className="h-8 bg-slate-200 rounded-xl w-48 mb-8" />
      <div className="grid grid-cols-3 gap-6 mb-8">
        {[...Array(3)].map((_, i) => <div key={i} className="h-60 bg-slate-200 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-2 gap-5">
        {[...Array(4)].map((_, i) => <div key={i} className="h-40 bg-slate-200 rounded-2xl" />)}
      </div>
    </div>
  );
}

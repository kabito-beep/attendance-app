import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Brain, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function StudentView() {
  const { subjectId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/student/subject/${subjectId}`)
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load subject data'))
      .finally(() => setLoading(false));
  }, [subjectId]);

  if (loading) return (
    <div className="page-container">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-slate-200 rounded-xl w-64" />
        <div className="h-48 bg-slate-200 rounded-2xl" />
      </div>
    </div>
  );

  const { subject, records, stats } = data || {};

  const monthlyData = {};
  records?.forEach(rec => {
    const key = format(new Date(rec.date), 'MMM yyyy');
    if (!monthlyData[key]) monthlyData[key] = { month: key, present: 0, absent: 0 };
    rec.status === 'Present' ? monthlyData[key].present++ : monthlyData[key].absent++;
  });
  const chartData = Object.values(monthlyData).slice(-6);

  const statusConfig = {
    good: { color: 'text-emerald-600', bg: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    warning: { color: 'text-amber-600', bg: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    danger: { color: 'text-red-600', bg: 'bg-red-500', badge: 'bg-red-50 text-red-700 border-red-200' },
  };
  const cfg = statusConfig[stats?.status] || statusConfig.good;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-start gap-4 mb-8">
        <Link to="/student" className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition-colors mt-0.5">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-sm bg-primary-50 text-primary-600 px-2.5 py-1 rounded-md font-medium">{subject?.subjectCode}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{subject?.subjectName}</h1>
          <p className="text-slate-400 text-sm mt-1">By {subject?.staffId?.name} • {subject?.department}</p>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Attendance', value: `${stats?.percentage || 0}%`, color: cfg.color },
          { label: 'Present', value: stats?.presentCount || 0, color: 'text-emerald-600' },
          { label: 'Absent', value: stats?.absentCount || 0, color: 'text-red-500' },
          { label: 'Total Classes', value: stats?.totalClasses || 0, color: 'text-slate-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card p-4 text-center">
            <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-slate-500 text-sm mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Attendance progress */}
      <div className="card p-6 mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-slate-700">Attendance Progress</h3>
          <span className={`text-sm font-bold ${cfg.color}`}>{stats?.percentage}%</span>
        </div>
        <div className="h-4 bg-slate-100 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full rounded-full ${cfg.bg} transition-all duration-700`}
            style={{ width: `${Math.min(stats?.percentage || 0, 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>0%</span>
          <span className="text-amber-500 font-medium">65% threshold</span>
          <span className="text-emerald-500 font-medium">75% required</span>
          <span>100%</span>
        </div>
        {/* 65 and 75 markers */}
        <div className="relative h-1 mt-1">
          <div className="absolute w-0.5 h-3 bg-amber-400 rounded" style={{ left: '65%', top: '-12px' }} />
          <div className="absolute w-0.5 h-3 bg-emerald-400 rounded" style={{ left: '75%', top: '-12px' }} />
        </div>
      </div>

      {/* AI Insight */}
      {stats?.aiInsight && (
        <div className={`card p-5 mb-6 border ${cfg.badge}`}>
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Brain size={18} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 mb-1">AI Attendance Advisor</p>
              <p className="text-sm leading-relaxed font-medium">{stats.aiInsight.message}</p>
              {stats.aiInsight.prediction && (
                <p className="text-xs text-slate-500 mt-1.5">{stats.aiInsight.prediction}</p>
              )}
              {stats.classesNeededFor75 > 0 && (
                <div className="mt-3 p-3 bg-white/70 rounded-xl">
                  <p className="text-xs font-medium text-slate-600">
                    📊 To reach <strong>75%</strong>: Attend next <strong>{stats.classesNeededFor75} consecutive class{stats.classesNeededFor75 > 1 ? 'es' : ''}</strong> without missing any.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Formula: (Present + x) / (Total + x) ≥ 75% → x = {stats.classesNeededFor75}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Monthly chart */}
      {chartData.length > 0 && (
        <div className="card p-6 mb-6">
          <h3 className="font-display font-semibold text-slate-800 mb-4">Monthly Breakdown</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '10px', color: '#f8fafc', fontSize: '12px' }} />
              <Bar dataKey="present" name="Present" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="absent" name="Absent" fill="#fca5a5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Attendance Records */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
          <h3 className="font-display font-semibold text-slate-800">Attendance Records</h3>
          <p className="text-slate-400 text-sm mt-0.5">{records?.length || 0} records</p>
        </div>
        <div className="max-h-96 overflow-y-auto scrollbar-thin">
          {records?.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p>No attendance records yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {records?.map((rec, i) => (
                <div key={i} className={`flex items-center gap-4 px-6 py-3.5 ${rec.status === 'Absent' ? 'bg-red-50/30' : ''}`}>
                  {rec.status === 'Present'
                    ? <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
                    : <XCircle size={16} className="text-red-400 flex-shrink-0" />
                  }
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">
                      {format(new Date(rec.date), 'EEEE, MMMM d, yyyy')}
                    </p>
                    {rec.remarks && <p className="text-xs text-slate-400 mt-0.5">{rec.remarks}</p>}
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    rec.status === 'Present' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
                  }`}>{rec.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

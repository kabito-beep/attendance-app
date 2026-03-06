import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Users, AlertTriangle, TrendingUp, Filter } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function AttendanceSummary() {
  const { subjectId } = useParams();
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    Promise.all([
      api.get(`/attendance/summary/${subjectId}`),
      api.get(`/staff/analytics/${subjectId}`)
    ]).then(([summaryRes, analyticsRes]) => {
      setData(summaryRes.data);
      setAnalytics(analyticsRes.data);
    }).catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, [subjectId]);

  const handleExportCSV = () => {
    if (!data?.studentSummary) return;
    const headers = ['Name', 'Register No', 'Present', 'Absent', 'Total', 'Percentage', 'Status'];
    const rows = data.studentSummary.map(s => [
      s.student.name, s.student.registerNumber, s.presentCount, s.absentCount, s.totalClasses, `${s.percentage}%`, s.status
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.subject?.subjectCode}_attendance.csv`;
    a.click();
  };

  if (loading) return <div className="page-container"><div className="h-8 bg-slate-200 rounded-xl w-64 animate-pulse" /></div>;

  const { subject, studentSummary, totalClasses } = data || {};
  const { dailyTrend, distribution } = analytics || {};

  const filteredStudents = studentSummary?.filter(s => {
    if (filter === 'danger') return s.percentage < 65;
    if (filter === 'warning') return s.percentage >= 65 && s.percentage < 75;
    if (filter === 'good') return s.percentage >= 75;
    return true;
  }) || [];

  const pieData = [
    { name: 'Above 75%', value: distribution?.above75 || 0, color: '#10b981' },
    { name: '65–75%', value: distribution?.between65_75 || 0, color: '#f59e0b' },
    { name: 'Below 65%', value: distribution?.below65 || 0, color: '#ef4444' },
  ];

  const trendData = dailyTrend?.slice(-15).map(d => ({
    date: format(new Date(d.date), 'MMM d'),
    attendance: d.percentage,
    present: d.present,
    total: d.total
  })) || [];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div className="flex items-start gap-4">
          <Link to="/staff" className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 transition-colors mt-0.5">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-sm bg-primary-50 text-primary-600 px-2.5 py-1 rounded-md font-medium">{subject?.subjectCode}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{subject?.subjectName}</h1>
            <p className="text-slate-500 mt-1">{totalClasses} classes conducted • {filteredStudents.length} students</p>
          </div>
        </div>
        <button onClick={handleExportCSV} className="btn-secondary">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Trend chart */}
        <div className="xl:col-span-2 card p-6">
          <h2 className="font-display font-semibold text-slate-800 mb-1">Daily Attendance Trend</h2>
          <p className="text-slate-400 text-sm mb-4">Average class attendance rate over time</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '10px', color: '#f8fafc', fontSize: '12px' }}
                formatter={(value) => [`${value}%`, 'Attendance']}
              />
              <Line type="monotone" dataKey="attendance" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Distribution Pie */}
        <div className="card p-6">
          <h2 className="font-display font-semibold text-slate-800 mb-4">Student Distribution</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '10px', color: '#f8fafc', fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5">
            {pieData.map(item => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-slate-600">{item.name}</span>
                </div>
                <span className="font-semibold text-slate-800">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        <Filter size={16} className="text-slate-400 mt-2.5 ml-1" />
        {['all', 'good', 'warning', 'danger'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all capitalize ${
              filter === f
                ? f === 'all' ? 'bg-slate-800 text-white'
                  : f === 'good' ? 'bg-emerald-500 text-white'
                  : f === 'warning' ? 'bg-amber-500 text-white'
                  : 'bg-red-500 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            {f === 'all' ? `All (${studentSummary?.length || 0})` :
             f === 'good' ? `✅ Good (${distribution?.above75 || 0})` :
             f === 'warning' ? `⚠️ Warning (${distribution?.between65_75 || 0})` :
             `🚨 Critical (${distribution?.below65 || 0})`}
          </button>
        ))}
      </div>

      {/* Student Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Student</th>
                <th className="text-center px-4 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Present</th>
                <th className="text-center px-4 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Absent</th>
                <th className="text-center px-4 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Total</th>
                <th className="text-center px-4 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Percentage</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">AI Insight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredStudents.map((item) => (
                <tr key={item.student.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-violet-400 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs font-bold">{item.student.name?.[0]}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{item.student.name}</p>
                        <p className="text-xs text-slate-400">{item.student.registerNumber}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-emerald-600 font-semibold text-sm">{item.presentCount}</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-red-500 font-semibold text-sm">{item.absentCount}</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-slate-600 text-sm">{item.totalClasses}</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`font-bold text-sm ${
                        item.percentage >= 75 ? 'text-emerald-600' : item.percentage >= 65 ? 'text-amber-600' : 'text-red-600'
                      }`}>{item.percentage}%</span>
                      <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.percentage >= 75 ? 'bg-emerald-400' : item.percentage >= 65 ? 'bg-amber-400' : 'bg-red-400'}`}
                          style={{ width: `${Math.min(item.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    {item.aiWarning ? (
                      <span className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
                        item.aiWarning.type === 'success' ? 'bg-emerald-50 text-emerald-700' :
                        item.aiWarning.type === 'warning' ? 'bg-amber-50 text-amber-700' :
                        'bg-red-50 text-red-700'
                      }`}>
                        {item.classesNeededFor75 > 0 ? `Need ${item.classesNeededFor75} more classes` : '✅ Good standing'}
                      </span>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredStudents.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Users size={32} className="mx-auto mb-2 opacity-30" />
              <p>No students match this filter</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

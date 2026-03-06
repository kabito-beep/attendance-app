import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, ArrowRight, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', role: 'student',
    registerNumber: '', department: '', year: '', section: '', phone: '', staffId: ''
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const data = await register(form);
      toast.success('Account created successfully! 🎉');
      navigate(data.user.role === 'staff' ? '/staff' : '/student');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const departments = ['Computer Science', 'Electronics', 'Mechanical', 'Civil', 'Mathematics', 'Physics', 'Chemistry'];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <GraduationCap size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-slate-900 text-2xl">Create Account</h1>
            <p className="text-slate-500 text-sm">Join EduAttend today</p>
          </div>
        </div>

        <div className="card p-8 animate-slide-up">
          {/* Role selector */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            {['student', 'staff'].map(role => (
              <button key={role} type="button"
                onClick={() => setForm(f => ({ ...f, role }))}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all capitalize ${
                  form.role === role ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {role === 'student' ? '🎓 Student' : '👨‍🏫 Staff'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name *</label>
                <input name="name" type="text" className="input-field" placeholder="John Doe" value={form.name} onChange={handleChange} required />
              </div>
              <div>
                <label className="label">Email Address *</label>
                <input name="email" type="email" className="input-field" placeholder="you@college.edu" value={form.email} onChange={handleChange} required />
              </div>

              {form.role === 'student' ? (
                <>
                  <div>
                    <label className="label">Register Number *</label>
                    <input name="registerNumber" type="text" className="input-field" placeholder="CS2021001" value={form.registerNumber} onChange={handleChange} required />
                  </div>
                  <div>
                    <label className="label">Year *</label>
                    <select name="year" className="select-field" value={form.year} onChange={handleChange} required>
                      <option value="">Select Year</option>
                      {[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Section</label>
                    <select name="section" className="select-field" value={form.section} onChange={handleChange}>
                      <option value="">Select Section</option>
                      {['A','B','C','D'].map(s => <option key={s} value={s}>Section {s}</option>)}
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <label className="label">Staff ID</label>
                  <input name="staffId" type="text" className="input-field" placeholder="STF001" value={form.staffId} onChange={handleChange} />
                </div>
              )}

              <div>
                <label className="label">Department *</label>
                <select name="department" className="select-field" value={form.department} onChange={handleChange} required>
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Phone</label>
                <input name="phone" type="tel" className="input-field" placeholder="9876543210" value={form.phone} onChange={handleChange} />
              </div>
              <div>
                <label className="label">Password *</label>
                <input name="password" type="password" className="input-field" placeholder="Min 6 characters" value={form.password} onChange={handleChange} required />
              </div>
              <div>
                <label className="label">Confirm Password *</label>
                <input name="confirmPassword" type="password" className="input-field" placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} required />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Link to="/login" className="btn-secondary flex-1">
                <ArrowLeft size={16} /> Back to Login
              </Link>
              <button type="submit" disabled={loading} className="btn-primary flex-1">
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Create Account <ArrowRight size={16} /></>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

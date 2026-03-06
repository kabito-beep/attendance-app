import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Eye, EyeOff, ArrowRight, BookOpen, Users, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import logo from '../assets/logo.jpeg';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '', role: 'student' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { toast.error('Please fill all fields'); return; }
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}! 👋`);
      navigate(data.user.role === 'staff' ? '/staff' : '/student');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'staff') setForm({ email: 'staff@college.edu', password: 'staff123', role: 'staff' });
    else setForm({ email: 'student@college.edu', password: 'student123', role: 'student' });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-900 via-primary-800 to-violet-900 relative overflow-hidden flex-col items-center justify-center p-12">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-violet-300 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 text-center">
          <div className="w-20 h-30 bg-white/15 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-white/20">
             <img
             src={logo}
  alt="College Logo"
  className="w-20 h-20 mx-auto mb-4"
  ></img>
          </div>
        
          
 
/
          <h1 className="font-display text-5xl font-bold text-white mb-4">Panimalar Engineering </h1>
          <p className="text-primary-200 text-xl mb-12 font-light">Smart Attendance Management</p>

          <div className="space-y-4 text-left">
            {[
              { icon: ClipboardFeature, title: 'AI-Powered Insights', desc: 'Smart predictions to help students maintain attendance' },
              { icon: BarChart3, title: 'Real-time Analytics', desc: 'Instant attendance charts and reports' },
              { icon: Users, title: 'Multi-role Access', desc: 'Separate portals for staff and students' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 glass rounded-xl p-4">
                <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{title}</p>
                  <p className="text-primary-300 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <GraduationCap size={16} className="text-white" />
            </div>
            <span className="font-display font-bold text-slate-800 text-lg">Panimalar Engineering College</span>
          </div>

          <div className="animate-slide-up">
            <h2 className="font-display text-3xl font-bold text-slate-900 mb-1">Welcome back</h2>
            <p className="text-slate-500 mb-8">Sign in to your account to continue</p>

            {/* Role selector */}
            <div className="flex rounded-xl bg-slate-200 p-1 mb-6">
              {['student', 'staff'].map(role => (
                <button
                  key={role}
                  onClick={() => setForm(f => ({ ...f, role }))}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 capitalize ${
                    form.role === role
                      ? 'bg-white text-primary-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {role === 'student' ? '🎓 Student' : '👨‍🏫 Staff'}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <input
                  type="email"
                  placeholder="you@college.edu"
                  className="input-field"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    className="input-field pr-12"
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 text-base"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>Sign In <ArrowRight size={18} /></>
                )}
              </button>
            </form>

            {/* Demo credentials */}
            <div className="mt-6 p-4 bg-primary-50 border border-primary-100 rounded-xl">
              <p className="text-xs font-semibold text-primary-700 mb-2">🧪 Demo Credentials</p>
              <div className="flex gap-2">
                <button onClick={() => fillDemo('student')} className="flex-1 text-xs bg-white border border-primary-200 text-primary-600 py-1.5 rounded-lg hover:bg-primary-50 transition-colors font-medium">
                  Fill Student
                </button>
                <button onClick={() => fillDemo('staff')} className="flex-1 text-xs bg-white border border-primary-200 text-primary-600 py-1.5 rounded-lg hover:bg-primary-50 transition-colors font-medium">
                  Fill Staff
                </button>
              </div>
            </div>

            <p className="text-center text-sm text-slate-500 mt-6">
              New user?{' '}
              <Link to="/register" className="text-primary-600 font-semibold hover:text-primary-700">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Icon helper
const ClipboardFeature = ({ size, className }) => (
  <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
  </svg>
);

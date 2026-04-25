// src/pages/LoginPage.jsx
import { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';

export default function LoginPage() {
  const { loginAsTailor, loginCustomerWithOTP, isLoadingAuth } = useAuth();
  const [isTailorLogin, setIsTailorLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleTailorLogin = async (e) => {
    e.preventDefault();
    setError('');
    const result = await loginAsTailor(email, password);
    if (!result.success) {
      setError(result.error || 'Login failed');
    }
  };

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setError('');
    const result = await loginCustomerWithOTP(phone);
    if (!result.success) {
      if (result.error === 'not_registered') {
        setError('Phone number not registered. Please visit the shop to register.');
      } else {
        setError('Login failed. Please try again.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Yasodha Tailoring</h1>
          <p className="text-slate-500 mt-2">Your perfect fit, every time</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setIsTailorLogin(true)}
            className={`flex-1 py-2 rounded-md font-medium transition-colors ${
              isTailorLogin ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            Tailor Login
          </button>
          <button
            onClick={() => setIsTailorLogin(false)}
            className={`flex-1 py-2 rounded-md font-medium transition-colors ${
              !isTailorLogin ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            Customer Login
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Tailor Login Form */}
        {isTailorLogin && (
          <form onSubmit={handleTailorLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400"
                placeholder="your@email.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400"
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingAuth}
              className="w-full py-2 bg-slate-800 text-white rounded-lg font-medium hover:bg-slate-700 disabled:opacity-50"
            >
              {isLoadingAuth ? 'Logging in...' : 'Login as Tailor'}
            </button>
          </form>
        )}

        {/* Customer Login Form */}
        {!isTailorLogin && (
          <form onSubmit={handleCustomerLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400"
                placeholder="9876543210"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingAuth}
              className="w-full py-2 bg-slate-800 text-white rounded-lg font-medium hover:bg-slate-700 disabled:opacity-50"
            >
              {isLoadingAuth ? 'Logging in...' : 'Login with OTP'}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-400">
          <p>© 2024 Yasodha Tailoring. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
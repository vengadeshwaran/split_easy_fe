import React, { useState } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Mail, Globe, Apple, Lock, KeyRound, Phone, Eye, EyeOff } from 'lucide-react';

export default function AuthScreen() {
  const { loginWithPhone, loginWithEmail, loginWithGoogle, needsPhoneAfterGoogle, completeGoogleRegistration } = useSplitEasy();

  const [method, setMethod] = useState<'phone' | 'email'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phoneNumber.trim()) {
      setError('Please enter your mobile phone number.');
      return;
    }

    if (!otpSent) {
      setLoading(true);
      setTimeout(() => {
        setOtpSent(true);
        setLoading(false);
      }, 800);
    } else {
      if (otpCode !== '1234' && otpCode.trim() !== '') {
        setError('Invalid verification code. Enter "1234" to simulate sign in.');
        return;
      }
      setLoading(true);
      try {
        await loginWithPhone(phoneNumber);
      } catch (err: any) {
        setError(err.message || 'Verification failed.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please fill out all fields.');
      return;
    }

    if (isRegistering) {
      if (!regPhone.trim()) {
        setError('Mobile number is required for registration.');
        return;
      }
      if (regPhone.replace(/\D/g, '').length < 7) {
        setError('Please enter a valid mobile number.');
        return;
      }
    }

    setLoading(true);
    try {
      await loginWithEmail(email, password, isRegistering ? regPhone : undefined, isRegistering ? regName : undefined);
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteGoogleReg = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!googlePhone.trim()) {
      setError('Mobile number is required.');
      return;
    }
    setLoading(true);
    try {
      await completeGoogleRegistration(googlePhone);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const simulateAppleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await loginWithEmail('vengadesh.apple@example.com', 'password123');
    } catch (err: any) {
      setError(err.message || 'Apple sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  // If Google OAuth succeeded but we need a phone number first
  if (needsPhoneAfterGoogle) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 bg-slate-50">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md p-8 bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-100/50"
        >
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="flex items-center justify-center w-14 h-14 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-650/20 text-white mb-3">
              <Phone className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">One Last Step</h2>
            <p className="text-sm text-slate-500 mt-1">Enter your mobile number to complete your account</p>
          </div>

          {error && (
            <div className="p-3 mb-4 text-xs font-medium text-red-600 bg-red-50 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleCompleteGoogleReg} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                autoFocus
                placeholder="+971 50 123 4567"
                value={googlePhone}
                onChange={(e) => setGooglePhone(e.target.value)}
                className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
              <p className="text-[11px] text-gray-400 mt-1.5">
                Your mobile number serves as your unique ID in SplitEasy.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : 'Complete Registration'}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 bg-slate-50">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 bg-white border border-slate-200 rounded-3xl shadow-xl shadow-slate-100/50"
      >
        {/* Header App Brand */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="flex items-center justify-center w-14 h-14 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-650/20 text-white mb-3">
            <span className="font-sans text-2xl font-black italic tracking-tighter">S</span>
            <span className="font-sans text-2xl font-black italic tracking-tighter -ml-1">E</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome to SplitEasy</h2>
          <p className="text-sm text-slate-500 mt-1">Split expenses and track group settlements easily</p>
        </div>

        {/* Tab Selector */}
        <div className="flex p-1 bg-gray-100 rounded-xl mb-6">
          <button
            onClick={() => { setMethod('phone'); setError(''); setIsRegistering(false); setShowPassword(false); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
              method === 'phone' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <span className="flex items-center justify-center gap-1.5">
              <Smartphone className="w-4 h-4" />
              Phone OTP
            </span>
          </button>
          <button
            onClick={() => { setMethod('email'); setError(''); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
              method === 'email' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <span className="flex items-center justify-center gap-1.5">
              <Mail className="w-4 h-4" />
              Email Login
            </span>
          </button>
        </div>

        {error && (
          <div className="p-3 mb-4 text-xs font-medium text-red-600 bg-red-50 rounded-lg">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {method === 'phone' ? (
            <motion.form
              key="phone-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handlePhoneSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-gray-400 font-medium">
                    +971
                  </span>
                  <input
                    type="tel"
                    disabled={otpSent || loading}
                    placeholder="50 123 4567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-14 pr-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>
              </div>

              {otpSent && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-1"
                >
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                    Enter Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="Enter 4-digit code (e.g. 1234)"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent tracking-widest text-center font-bold"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Simulation Note: Enter code <strong className="text-gray-600">1234</strong> to proceed.
                  </p>
                </motion.div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : otpSent ? 'Verify & Continue' : 'Get OTP Code'}
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="email-form"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onSubmit={handleEmailSubmit}
              className="space-y-4"
            >
              {/* Register mode toggle header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  {isRegistering ? 'Create Account' : 'Sign In'}
                </span>
                <button
                  type="button"
                  onClick={() => { setIsRegistering(!isRegistering); setError(''); setShowPassword(false); }}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-bold underline"
                >
                  {isRegistering ? 'Already have an account?' : 'New user? Register'}
                </button>
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    disabled={loading}
                    placeholder="Your full name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={loading}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    disabled={loading}
                    placeholder="+971 50 123 4567"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Your mobile number is your unique ID in SplitEasy.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    disabled={loading}
                    placeholder="Enter password..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-indigo-600/20 cursor-pointer flex items-center justify-center"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : isRegistering ? 'Create Account' : 'Sign In'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Divider */}
        <div className="relative flex py-5 items-center">
          <div className="flex-grow border-t border-gray-100"></div>
          <span className="flex-shrink mx-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Or login via</span>
          <div className="flex-grow border-t border-gray-100"></div>
        </div>

        {/* Social SSO buttons */}
        <div className="grid grid-cols-2 gap-3.5">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 hover:bg-gray-50 active:scale-95 text-gray-700 text-sm font-medium rounded-xl transition-all cursor-pointer"
          >
            <Globe className="w-4 h-4 text-red-500" />
            Google
          </button>
          <button
            onClick={simulateAppleLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-2.5 px-4 border border-gray-200 hover:bg-gray-50 active:scale-95 text-gray-700 text-sm font-medium rounded-xl transition-all cursor-pointer"
          >
            <Apple className="w-4 h-4 text-gray-950" />
            Apple ID
          </button>
        </div>

        {/* Hints */}
        <div className="text-center mt-6 text-xs text-gray-400 font-medium">
          New users must provide a mobile number during registration. It serves as your unique identifier.
        </div>
      </motion.div>
    </div>
  );
}

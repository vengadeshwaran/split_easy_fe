import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { motion } from 'motion/react';
import { 
  User, Bell, Coins, Languages, Shield, LogOut, Check, 
  HelpCircle, Sparkles, Sliders, Smartphone, Lock 
} from 'lucide-react';

export default function SettingsTab() {
  const { currentUser, updateProfile, currencies, getCurrencySymbol } = useSplitEasy();
  
  // States
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profileEmail, setProfileEmail] = useState(currentUser?.email || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phoneNumber || '');
  const [profilePhoto, setProfilePhoto] = useState(currentUser?.profilePhotoUrl || '');
  const [prefCurrency, setPrefCurrency] = useState(currentUser?.preferredCurrency || 'AED');
  
  const [pushNotifs, setPushNotifs] = useState(currentUser?.notification_push ?? true);
  const [emailNotifs, setEmailNotifs] = useState(currentUser?.notification_email ?? true);
  const [smsNotifs, setSMSNotifs] = useState(true);

  const [activeLang, setActiveLang] = useState('English');
  const [activeTheme, setActiveTheme] = useState<'light' | 'dark' | 'system'>('light');

  const [saving, setSaving] = useState(false);

  // Sync form fields whenever the logged-in user changes (login/logout)
  useEffect(() => {
    if (!currentUser) return;
    setProfileName(currentUser.name);
    setProfileEmail(currentUser.email);
    setProfilePhone(currentUser.phoneNumber);
    setProfilePhoto(currentUser.profilePhotoUrl || '');
    setPrefCurrency(currentUser.preferredCurrency || 'AED');
    setPushNotifs(currentUser.notification_push ?? true);
    setEmailNotifs(currentUser.notification_email ?? true);
  }, [currentUser?.id]);

  if (!currentUser) return null;

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await updateProfile({
        name: profileName,
        email: profileEmail,
        phoneNumber: profilePhone,
        profilePhotoUrl: profilePhoto,
        preferredCurrency: prefCurrency,
        notification_push: pushNotifs,
        notification_email: emailNotifs,
      });
      alert('Your user profile and settings preferences were updated successfully!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAdminSim = async () => {
    try {
      await updateProfile({
        isAdmin: !currentUser.isAdmin
      });
      alert(`Testing simulation: Administrative privileges toggled to: ${!currentUser.isAdmin}`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-gray-950 tracking-tight">App Preferences & Profile</h2>
        <p className="text-sm text-gray-500 mt-1">Configure default settlement currencies, notifications, and edit profile details</p>
      </div>

      <form onSubmit={handleUpdateProfileSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: Profile card */}
        <div className="lg:col-span-8 bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5 border-b border-gray-50 pb-3">
            <User className="text-indigo-600 w-4.5 h-4.5" />
            Edit Profile Parameters
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <img 
              src={profilePhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'} 
              alt={currentUser.name} 
              className="w-20 h-20 rounded-2xl object-cover shadow-md border-2 border-indigo-50"
            />
            <div className="flex-1 w-full space-y-1">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide">Profile Photo Web Link</label>
              <input
                type="url"
                value={profilePhoto}
                onChange={(e) => setProfilePhoto(e.target.value)}
                placeholder="https://unsplash.com/..."
                className="w-full px-4 py-2.5 text-xs text-slate-600 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-505 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Liam Smith"
                className="w-full px-4 py-2.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1.5">Registered Email</label>
              <input
                type="email"
                required
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="liam@domain.com"
                className="w-full px-4 py-2.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1.5">Mobile Contact Line</label>
              <input
                type="tel"
                required
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="+971 50 XXXXX5"
                className="w-full px-4 py-2.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-550 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1.5">Preferred Global Currency</label>
              <select
                value={prefCurrency}
                onChange={(e) => setPrefCurrency(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-gray-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {currencies.filter(c => c.enabled).map(c => (
                  <option key={c.code} value={c.code}>{c.name} ({c.symbol})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Test Sandbox tools triggers */}
          <div className="bg-slate-50 p-4 rounded-2xl space-y-3.5">
            <h4 className="font-extrabold text-xs text-slate-800 uppercase flex items-center gap-1">
              <Shield className="w-4 h-4 text-slate-600" />
              Developer Simulation Sandbox
            </h4>
            <p className="text-[11px] text-gray-500 leading-normal">
              Toggle administrative privileges locally to preview how the SplitEasy admin dashboard monitors and suspending users dynamically.
            </p>
            <button
              type="button"
              onClick={handleToggleAdminSim}
              className={`text-xs font-bold py-2 px-4 rounded-xl transition-all cursor-pointer ${
                currentUser.isAdmin 
                  ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-sm' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
              }`}
            >
              {currentUser.isAdmin ? 'Relinquish Admin License' : 'Simulate Administrator Mode'}
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2 disabled:opacity-50"
          >
            {saving ? 'Saving changes...' : 'Publish Consolidated Preferences'}
          </button>
        </div>

        {/* Right column: app preferences notifications toggling */}
        <div className="lg:col-span-4 space-y-6">
          {/* Notification settings panel */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5 border-b border-gray-50 pb-3">
              <Bell className="text-indigo-600 w-4.5 h-4.5" />
              Notifs Configuration
            </h3>

            <div className="space-y-4 text-xs font-semibold">
              {[
                { title: 'Push Notification Alerts', desc: 'Realtime alerts when added to new splits', val: pushNotifs, setter: setPushNotifs },
                { title: 'Email Digest Receipts', desc: 'Daily settlement logs and balance summaries', val: emailNotifs, setter: setEmailNotifs },
                { title: 'SMS Payment Reminders', desc: '1-to-1 reminders for unpaid expense balances', val: smsNotifs, setter: setSMSNotifs }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-gray-800">{item.title}</div>
                    <div className="text-[10px] text-gray-400 font-medium">{item.desc}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => item.setter(!item.val)}
                    className={`w-11 h-6 rounded-full transition-all flex items-center p-0.5 shrink-0 cursor-pointer ${
                      item.val ? 'bg-indigo-600 justify-end' : 'bg-gray-200 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 bg-white rounded-full shadow-sm"></span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Localization parameters settings */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5 border-b border-gray-50 pb-3">
              <Languages className="text-indigo-600 w-4.5 h-4.5" />
              Language & UI Localization
            </h3>

            <div className="space-y-2.5 text-xs text-gray-600 font-semibold">
              {['English', 'Spanish', 'French', 'Arabic', 'Hindi'].map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveLang(lang)}
                  className={`w-full text-left py-2 px-3 rounded-xl flex items-center justify-between border cursor-pointer transition-colors ${
                    activeLang === lang 
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-850 font-bold' 
                      : 'bg-white border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <span>{lang}</span>
                  {activeLang === lang && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </button>
              ))}
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}

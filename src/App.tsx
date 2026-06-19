import React, { useState, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import { SplitEasyProvider, useSplitEasy } from './store/SplitEasyStore';
import AuthScreen from './components/AuthScreen';

const Dashboard    = lazy(() => import('./components/Dashboard'));
const GroupsTab    = lazy(() => import('./components/GroupsTab'));
const FriendsTab   = lazy(() => import('./components/FriendsTab'));
const RequestsTab  = lazy(() => import('./components/RequestsTab'));
const ReportsTab   = lazy(() => import('./components/ReportsTab'));
const SettingsTab  = lazy(() => import('./components/SettingsTab'));
const AdminPanel   = lazy(() => import('./components/AdminPanel'));
import {
  Settings, LayoutDashboard, UsersRound, User,
  Speech, FileClock, ShieldAlert, Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function AppContent() {
  const { currentUser, paymentRequests, logout } = useSplitEasy();
  const location = useLocation();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  if (!currentUser) {
    return <AuthScreen />;
  }

  const pendingReceivedCount = paymentRequests.filter(
    r => r.targetUserId === currentUser.id && r.status === 'pending'
  ).length;

  const sidebarItems = [
    { path: '/dashboard', label: 'Dashboard',           icon: LayoutDashboard },
    { path: '/groups',    label: 'Groups Split',        icon: UsersRound },
    { path: '/friends',   label: 'Friends & Lists',     icon: User },
    { path: '/requests',  label: 'Repayment Requests',  icon: Speech, badge: pendingReceivedCount },
    { path: '/reports',   label: 'Audit Reports',       icon: FileClock },
    { path: '/settings',  label: 'User Settings',       icon: Settings },
  ];

  const mobileNavItems = [
    { path: '/dashboard', label: 'Home',     icon: LayoutDashboard },
    { path: '/groups',    label: 'Groups',   icon: UsersRound },
    { path: '/friends',   label: 'Friends',  icon: User },
    { path: '/requests',  label: 'Requests', icon: Speech, badge: pendingReceivedCount },
  ];

  const isMoreActive = ['/reports', '/settings', '/admin'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans transition-colors duration-350">

      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">

          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-600/20 select-none">
              SE
            </div>
            <div>
              <div className="font-black text-slate-950 text-base tracking-tight leading-none">SplitEasy</div>
              <span className="text-[9px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full font-bold uppercase mt-1 inline-block">
                v1.2.0 Active
              </span>
            </div>
          </NavLink>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-full text-[10px] font-bold text-slate-500">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              Local Sandbox Mode
            </div>
            <button
              onClick={logout}
              className="text-xs text-rose-600 hover:bg-rose-50 font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Log Out
            </button>
          </div>

        </div>
      </header>

      {/* Main Layout */}
      <main className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-6 pb-24 md:pb-6 flex-1 flex flex-col md:flex-row gap-6">

        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 shrink-0 flex-col gap-2">

          <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm space-y-1.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-3.5 mb-2">
              Workspace Menu
            </div>

            {sidebarItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between py-2.5 px-3.5 rounded-2xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-650/15'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded-full ${
                      isActive ? 'bg-white text-indigo-600' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          {currentUser.isAdmin && (
            <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm">
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 py-2.5 px-3.5 rounded-2xl text-xs font-bold transition-all border border-dashed ${
                    isActive
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/10'
                      : 'text-purple-600 hover:bg-purple-50 hover:text-purple-700 border-purple-200'
                  }`
                }
              >
                <ShieldAlert className="w-4 h-4 shrink-0 animate-pulse" />
                <span>Admin Console</span>
              </NavLink>
            </div>
          )}

          <div className="p-4 bg-indigo-50/40 border border-indigo-100/30 rounded-3xl text-xs leading-normal space-y-1.5 mt-2">
            <span className="font-extrabold uppercase text-[10px] tracking-wider text-indigo-600 block">
              Splitwise-like Simple Tracking
            </span>
            <p className="text-slate-500">
              Manage shared bills for trips, roommate rent splits, and dining with friends. Actual settlement is done manually outside the app.
            </p>
          </div>

        </aside>

        {/* Page Content with Route Animation */}
        <section className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
            >
              <Suspense fallback={<div className="flex items-center justify-center h-40 text-slate-400 text-sm">Loading...</div>}>
                <Routes>
                  <Route path="/"          element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/groups"    element={<GroupsTab />} />
                  <Route path="/friends"   element={<FriendsTab />} />
                  <Route path="/requests"  element={<RequestsTab />} />
                  <Route path="/reports"   element={<ReportsTab />} />
                  <Route path="/settings"  element={<SettingsTab />} />
                  {currentUser.isAdmin && (
                    <Route path="/admin" element={<AdminPanel />} />
                  )}
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </section>

      </main>

      {/* Footer */}
      <footer className="hidden md:block bg-white border-t border-gray-100 py-5 text-center text-xs text-gray-400 mt-12 bg-neutral-50/30">
        <p className="font-semibold text-gray-500 uppercase tracking-wider text-[9px]">SplitEasy Expense Settling Manager</p>
        <p className="mt-1">All data is stored locally in your browser.</p>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-xl md:hidden flex justify-around items-center px-1 py-1">
        {mobileNavItems.map(item => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center relative py-1 px-2 flex-1 transition-colors active:scale-95"
            >
              <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400'}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className={`text-[9px] mt-0.5 font-semibold leading-tight ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}>
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-0.5 right-2 bg-rose-500 text-white text-[8px] font-extrabold min-w-[14px] h-[14px] flex items-center justify-center rounded-full border border-white px-0.5">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}

        {/* More Button */}
        <button
          onClick={() => setIsMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center relative py-1 px-2 flex-1 transition-colors active:scale-95"
        >
          <div className={`p-1.5 rounded-xl transition-all ${isMoreActive ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400'}`}>
            <Menu className="w-5 h-5" />
          </div>
          <span className={`text-[9px] mt-0.5 font-semibold leading-tight ${isMoreActive ? 'text-indigo-600' : 'text-slate-400'}`}>
            More
          </span>
        </button>
      </nav>

      {/* Mobile Bottom Drawer */}
      <AnimatePresence>
        {isMobileDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900 z-50 md:hidden"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[28px] z-50 shadow-2xl p-5 md:hidden max-h-[80vh] overflow-y-auto"
            >
              <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5" />

              <h3 className="font-extrabold text-slate-900 text-sm mb-3 uppercase tracking-wider text-center">
                More
              </h3>

              <div className="space-y-1.5">
                {[
                  { path: '/reports',  label: 'Audit Reports', icon: FileClock,  desc: 'Printable settlement summaries' },
                  { path: '/settings', label: 'User Settings', icon: Settings,   desc: 'Profile, currencies & localization' },
                ].map(item => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl transition-all ${
                        isActive
                          ? 'bg-indigo-50 border border-indigo-200'
                          : 'hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      <div className={`p-2 rounded-xl shrink-0 ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className={`font-bold text-xs ${isActive ? 'text-indigo-700' : 'text-slate-800'}`}>{item.label}</div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{item.desc}</div>
                      </div>
                    </NavLink>
                  );
                })}

                {currentUser.isAdmin && (
                  <NavLink
                    to="/admin"
                    onClick={() => setIsMobileDrawerOpen(false)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl transition-all ${
                      location.pathname === '/admin'
                        ? 'bg-purple-50 border border-purple-200'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${location.pathname === '/admin' ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-600'}`}>
                      <ShieldAlert className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className={`font-bold text-xs ${location.pathname === '/admin' ? 'text-purple-700' : 'text-slate-800'}`}>Admin Console</div>
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5">Manage currencies & system variables</div>
                    </div>
                  </NavLink>
                )}
              </div>

              {/* Status pill */}
              <div className="mt-5 p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  Local Sandbox Mode
                </span>
                <span className="text-[9px] text-slate-400 font-mono">v1.2.0</span>
              </div>

              <button
                onClick={() => { logout(); setIsMobileDrawerOpen(false); }}
                className="w-full mt-3 py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Log Out
              </button>

              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="w-full mt-2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 font-medium text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function App() {
  return (
    <SplitEasyProvider>
      <AppContent />
    </SplitEasyProvider>
  );
}

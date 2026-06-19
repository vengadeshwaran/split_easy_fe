import React, { useState } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { CurrencyConfig, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, Layers, Landmark, MessageSquarePlus, RefreshCw,
  Ban, ShieldAlert, CheckCircle, Plus, ToggleLeft, ToggleRight,
  Trash, MessageCircle, AlertTriangle, Coins, Bell, Settings,
  Eye, EyeOff, Lock, Unlock, CreditCard
} from 'lucide-react';

export default function AdminPanel() {
  const {
    currentUser, users, groups, expenses, settlements, currencies, splitPermissions,
    adminSetUserStatus, adminDeleteGroup, adminUpdateCurrency, adminAddCurrency,
    adminBroadcastNotification, adminUpdateSplitPermissions, getCurrencySymbol
  } = useSplitEasy();

  const [activeTab, setActiveTab] = useState<'users' | 'groups' | 'currencies' | 'notifications' | 'permissions'>('users');
  
  // Custom states for notifications
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [reminderFrequency, setReminderFrequency] = useState<'daily' | '3days' | 'weekly'>('3days');
  const [customTemplate, setCustomTemplate] = useState('Friendly reminder to clear your SplitEasy balances!');

  // Custom states for currencies
  const [showAddCurrency, setShowAddCurrency] = useState(false);
  const [newCurrCode, setNewCurrCode] = useState('');
  const [newCurrSymbol, setNewCurrSymbol] = useState('');
  const [newCurrName, setNewCurrName] = useState('');

  if (!currentUser?.isAdmin) {
    return (
      <div className="p-8 text-center bg-rose-50 rounded-3xl border border-rose-100 max-w-md mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h4 className="font-extrabold text-gray-900 text-lg">Access Denied</h4>
        <p className="text-xs text-rose-600 mt-2">
          Only administrators can access this workspace console. Switch profile inside the settings tab to test!
        </p>
      </div>
    );
  }

  const activeCurrencySymbol = getCurrencySymbol();

  // Aggregate stats
  const totalUsersCount = users.length;
  const activeUsersCount = users.filter(u => u.status === 'active').length;
  const totalGroupsCount = groups.length;
  const totalExpensesCount = expenses.length;
  const pendingSettlesCount = expenses.filter(e => e.settlementStatus !== 'paid').length;
  
  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMsg.trim()) return;

    await adminBroadcastNotification(broadcastMsg);
    setBroadcastMsg('');
    alert("Alert notification broadcasted and logged successfully!");
  };

  const handleCreateCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCurrCode.trim() || !newCurrSymbol.trim() || !newCurrName.trim()) return;

    const newCurr: CurrencyConfig = {
      code: newCurrCode.trim().toUpperCase(),
      symbol: newCurrSymbol.trim(),
      name: newCurrName.trim(),
      enabled: true,
      isDefault: false
    };

    await adminAddCurrency(newCurr);
    setNewCurrCode('');
    setNewCurrSymbol('');
    setNewCurrName('');
    setShowAddCurrency(false);
  };

  const handleToggleCurrencyEnabled = (code: string, currentEnabled: boolean) => {
    adminUpdateCurrency(code, { enabled: !currentEnabled });
  };

  const handleSetDefaultCurrency = (code: string) => {
    adminUpdateCurrency(code, { isDefault: true, enabled: true });
  };

  const handleUpdateUserStatus = (userId: string, currentStatus: 'active' | 'suspended') => {
    if (userId === currentUser.id) {
      alert("You cannot suspend your own admin account!");
      return;
    }
    const targetStatus = currentStatus === 'active' ? 'suspended' : 'active';
    adminSetUserStatus(userId, targetStatus);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-gray-950 tracking-tight">Admin Console Dashboard</h2>
        <p className="text-sm text-gray-500 mt-1">Configure global currencies, toggle member suspensions, and manage system alerts</p>
      </div>

      {/* Aggregate Statistics Widgets Row */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {[
          { title: 'Total Users', value: totalUsersCount, icon: Users, color: 'text-blue-600 bg-blue-50' },
          { title: 'Active Members', value: activeUsersCount, icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50' },
          { title: 'Total Groups', value: totalGroupsCount, icon: Layers, color: 'text-purple-600 bg-purple-50' },
          { title: 'Total Bills Split', value: totalExpensesCount, icon: Coins, color: 'text-slate-600 bg-slate-50' },
          { title: 'Open Balances', value: pendingSettlesCount, icon: Landmark, color: 'text-amber-600 bg-amber-50' },
          { title: 'Schedule Txs', value: '4 active', icon: Bell, color: 'text-rose-600 bg-rose-50' }
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{stat.title}</span>
                <span className={`p-1.5 rounded-lg ${stat.color}`}><Icon className="w-3.5 h-3.5" /></span>
              </div>
              <div className="text-lg font-black text-gray-900 mt-1">{stat.value}</div>
            </div>
          );
        })}
      </div>

      {/* Control Tabs Row */}
      <div className="flex p-1 bg-gray-100 rounded-xl max-w-2xl">
        {[
          { tab: 'users', label: 'Users' },
          { tab: 'groups', label: 'Groups' },
          { tab: 'currencies', label: 'Currencies' },
          { tab: 'notifications', label: 'Reminders' },
          { tab: 'permissions', label: 'Split Rules' },
        ].map(item => (
          <button
            key={item.tab}
            onClick={() => setActiveTab(item.tab as any)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === item.tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* USERS MANAGER */}
        {activeTab === 'users' && (
          <motion.div 
            key="admin-users"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4"
          >
            <h3 className="font-bold text-sm text-gray-950">System Profile Registry ({users.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider">
                    <th className="pb-3 pl-2">User Profile</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Privileges</th>
                    <th className="pb-3 text-center">App status</th>
                    <th className="pb-3 text-right pr-2">Administrative toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 uppercase font-mono text-[11px] leading-relaxed">
                  {users.map(user => (
                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 pl-2 flex items-center gap-2.5">
                        <img 
                          src={user.profilePhotoUrl} 
                          alt={user.name} 
                          className="w-8 h-8 rounded-lg object-cover"
                        />
                        <div className="normal-case font-bold font-sans">
                          {user.name} 
                          {user.id === currentUser.id && <span className="ml-1 text-[9px] bg-blue-100 text-blue-800 px-1 rounded">You</span>}
                        </div>
                      </td>
                      <td className="py-3.5 lowercase font-sans text-gray-500">{user.email}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase ${user.isAdmin ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-150 bg-gray-100 text-gray-500'}`}>
                          {user.isAdmin ? 'system Admin' : 'Registered User'}
                        </span>
                      </td>
                      <td className="py-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase ${user.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right pr-2">
                        <button
                          disabled={user.id === currentUser.id}
                          onClick={() => handleUpdateUserStatus(user.id, user.status)}
                          className={`font-semibold font-sans text-[11px] px-2.5 py-1 rounded-lg transition-all active:scale-95 disabled:opacity-30 cursor-pointer ${
                            user.status === 'active' 
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' 
                              : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                          }`}
                        >
                          {user.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* GROUPS MANAGER */}
        {activeTab === 'groups' && (
          <motion.div 
            key="admin-groups"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4"
          >
            <h3 className="font-bold text-sm text-gray-950">Active Splits Groups Registry ({groups.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Group Name</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Assemble Membership</th>
                    <th className="pb-3">Expenses count</th>
                    <th className="pb-3 text-right pr-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {groups.map(grp => {
                    const grpExpsAndBills = expenses.filter(e => e.groupId === grp.id);
                    return (
                      <tr key={grp.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 pl-2 flex items-center gap-2.5">
                          <img 
                            src={grp.profileImageUrl} 
                            alt={grp.name} 
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                          <span className="font-bold text-gray-800">{grp.name}</span>
                        </td>
                        <td className="py-3 capitalize text-gray-500">{grp.type}</td>
                        <td className="py-3 text-gray-500">{grp.memberIds.length} users active</td>
                        <td className="py-3 font-semibold text-gray-700">{grpExpsAndBills.length} splits</td>
                        <td className="py-3 text-right pr-2">
                          <button
                            onClick={() => {
                              if (window.confirm(`Force delete group "${grp.name}"? This deletes matching splits!`)) {
                                adminDeleteGroup(grp.id);
                              }
                            }}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold px-2.5 py-1 rounded-lg transition-all active:scale-95 cursor-pointer text-[10px]"
                          >
                            Delete Group
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* CURRENCIES MANAGER */}
        {activeTab === 'currencies' && (
          <motion.div 
            key="admin-currencies"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-6"
          >
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-gray-955 text-gray-950 flex items-center gap-1.5">
                  <Coins className="text-indigo-600 w-4 h-4" />
                  App Currency Configuration
                </h3>
                <button
                  onClick={() => setShowAddCurrency(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-1.5 px-3 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Currency
                </button>
              </div>

              <div className="divide-y divide-gray-50">
                {currencies.map(curr => (
                  <div key={curr.code} className="py-3.5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-gray-950 text-sm font-mono bg-slate-100 px-2 py-0.5 rounded shadow-inner">
                          {curr.symbol}
                        </span>
                        <span className="font-bold text-gray-800 text-sm">
                          {curr.name} ({curr.code})
                        </span>
                        {curr.isDefault && (
                          <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                            Default
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {!curr.isDefault && (
                        <button
                          onClick={() => handleSetDefaultCurrency(curr.code)}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold text-[10px] py-1 px-2 rounded-lg cursor-pointer transition-colors"
                        >
                          Make Default
                        </button>
                      )}

                      <button
                        onClick={() => handleToggleCurrencyEnabled(curr.code, curr.enabled)}
                        disabled={curr.isDefault}
                        className="text-gray-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      >
                        {curr.enabled ? (
                          <ToggleRight className="w-8 h-8 text-indigo-600" />
                        ) : (
                          <ToggleLeft className="w-8 h-8 text-gray-300" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* SPLIT PERMISSIONS */}
        {activeTab === 'permissions' && (
          <motion.div
            key="admin-permissions"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-4"
          >
            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-indigo-800">Global Split Rules</p>
                <p className="text-[11px] text-indigo-600 mt-0.5">
                  These rules apply to all groups and splits across the app. Changes take effect immediately for all users.
                </p>
              </div>
            </div>

            {/* Permission Card 1: View Split Amounts */}
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Eye className="w-4.5 h-4.5 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Split Amount Visibility</h4>
                  <p className="text-[11px] text-gray-400 mt-0.5">Who can see each participant's individual split amounts in expenses</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => adminUpdateSplitPermissions({ allCanViewAmounts: true })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    splitPermissions.allCanViewAmounts
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Eye className={`w-4 h-4 ${splitPermissions.allCanViewAmounts ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${splitPermissions.allCanViewAmounts ? 'text-indigo-700' : 'text-gray-600'}`}>
                      All Participants
                    </span>
                    {splitPermissions.allCanViewAmounts && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Everyone in the split can see all individual share amounts</p>
                </button>

                <button
                  onClick={() => adminUpdateSplitPermissions({ allCanViewAmounts: false })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    !splitPermissions.allCanViewAmounts
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <EyeOff className={`w-4 h-4 ${!splitPermissions.allCanViewAmounts ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${!splitPermissions.allCanViewAmounts ? 'text-indigo-700' : 'text-gray-600'}`}>
                      Organizer Only
                    </span>
                    {!splitPermissions.allCanViewAmounts && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Only the expense creator can view other participants' amounts</p>
                </button>
              </div>
            </div>

            {/* Permission Card 2: Settle Up Access */}
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <CreditCard className="w-4.5 h-4.5 text-emerald-600" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Settle Up Permission</h4>
                  <p className="text-[11px] text-gray-400 mt-0.5">Who can trigger the "Settle Up" action to clear group debts</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => adminUpdateSplitPermissions({ allCanSettleUp: false })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    !splitPermissions.allCanSettleUp
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Lock className={`w-4 h-4 ${!splitPermissions.allCanSettleUp ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${!splitPermissions.allCanSettleUp ? 'text-indigo-700' : 'text-gray-600'}`}>
                      Debtor Only
                    </span>
                    {!splitPermissions.allCanSettleUp && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Only the person who owes can click Settle Up on their own debt</p>
                </button>

                <button
                  onClick={() => adminUpdateSplitPermissions({ allCanSettleUp: true })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    splitPermissions.allCanSettleUp
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Unlock className={`w-4 h-4 ${splitPermissions.allCanSettleUp ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${splitPermissions.allCanSettleUp ? 'text-indigo-700' : 'text-gray-600'}`}>
                      All Participants
                    </span>
                    {splitPermissions.allCanSettleUp && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Any group member can settle any outstanding debt on behalf of the debtor</p>
                </button>
              </div>
            </div>

            {/* Permission Card 3: Mark as Paid */}
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-4.5 h-4.5 text-amber-600" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Mark as Paid Access</h4>
                  <p className="text-[11px] text-gray-400 mt-0.5">Who can confirm and mark expense settlements as fully paid</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => adminUpdateSplitPermissions({ organizerOnlyMarkPaid: true })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    splitPermissions.organizerOnlyMarkPaid
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Lock className={`w-4 h-4 ${splitPermissions.organizerOnlyMarkPaid ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${splitPermissions.organizerOnlyMarkPaid ? 'text-indigo-700' : 'text-gray-600'}`}>
                      Organizer Only
                    </span>
                    {splitPermissions.organizerOnlyMarkPaid && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Only the expense creator/payer can confirm that payment was received</p>
                </button>

                <button
                  onClick={() => adminUpdateSplitPermissions({ organizerOnlyMarkPaid: false })}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    !splitPermissions.organizerOnlyMarkPaid
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-100 bg-gray-50 hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Unlock className={`w-4 h-4 ${!splitPermissions.organizerOnlyMarkPaid ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <span className={`text-xs font-bold ${!splitPermissions.organizerOnlyMarkPaid ? 'text-indigo-700' : 'text-gray-600'}`}>
                      All Participants
                    </span>
                    {!splitPermissions.organizerOnlyMarkPaid && (
                      <span className="ml-auto text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400">Any participant can mark an expense settlement as paid</p>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* NOTIFICATIONS & REMINDERS */}
        {activeTab === 'notifications' && (
          <motion.div 
            key="admin-notifs"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {/* System broadcast controls */}
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-gray-950 flex items-center gap-1.5">
                <Bell className="text-indigo-600 w-4.5 h-4.5" />
                Live Broadcast Notification
              </h3>
              <p className="text-xs text-gray-400">
                Directly alerts and leaves permanent audit lines for every active user registered on the app.
              </p>

              <form onSubmit={handleBroadcast} className="space-y-4">
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Scheduled database maintenance scheduled tonight at 11:00 PM GST..."
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  className="w-full text-xs p-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-medium"
                ></textarea>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all active:scale-95"
                >
                  Broadcast System Message
                </button>
              </form>
            </div>

            {/* Scheduled Reminders Configurations */}
            <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-gray-955 text-gray-950 flex items-center gap-1.5">
                <Settings className="text-indigo-600 w-4.5 h-4.5" />
                Automated Settlement Reminders
              </h3>
              <p className="text-xs text-gray-400">
                Configure default schedules and standard alert templates for outstanding debts.
              </p>

              <div className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="block text-gray-400 uppercase tracking-wide text-[10px] mb-2">Automated Cron Execution</label>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    {[
                      { freq: 'daily', label: 'Daily Interval' },
                      { freq: '3days', label: 'Every 3 Days' },
                      { freq: 'weekly', label: 'Weekly Schedule' }
                    ].map(item => (
                      <button
                        key={item.freq}
                        type="button"
                        onClick={() => setReminderFrequency(item.freq as any)}
                        className={`p-2 rounded-xl border font-bold cursor-pointer transition-colors ${
                          reminderFrequency === item.freq 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                            : 'bg-white border-gray-100 text-gray-600 hover:border-gray-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-400 uppercase tracking-wide text-[10px] mb-1.5">Default Reminder Message Template</label>
                  <input
                    type="text"
                    value={customTemplate}
                    onChange={(e) => setCustomTemplate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium"
                  />
                </div>

                <div className="p-3 bg-gray-50 rounded-2xl flex items-start gap-2 text-gray-500 text-[10px] leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    System tasks running behind mock cron worker will automatically format: <br />
                    <strong className="text-gray-700">"Hey [Name], [Template]! You owe [Payer] [Currency] [Amount]."</strong>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD CURRENCY MODAL */}
      <AnimatePresence>
        {showAddCurrency && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Add Active Currency</h3>
                  <p className="text-[11px] text-indigo-100">Activate new settlement rates and displays</p>
                </div>
                <button 
                  onClick={() => setShowAddCurrency(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateCurrency} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Currency Code (3-char)</label>
                  <input
                    type="text"
                    maxLength={3}
                    required
                    placeholder="e.g. CAD, JPY, SGD"
                    value={newCurrCode}
                    onChange={(e) => setNewCurrCode(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Currency Symbol</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. C$, ¥, S$"
                    value={newCurrSymbol}
                    onChange={(e) => setNewCurrSymbol(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Currency Standard Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Canadian Dollar"
                    value={newCurrName}
                    onChange={(e) => setNewCurrName(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2"
                >
                  Register Currency Config
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

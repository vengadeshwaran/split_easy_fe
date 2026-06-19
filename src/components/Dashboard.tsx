import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { calculateBalances } from '../utils/balanceCalculator';
import { motion } from 'motion/react';
import { 
  ArrowUpRight, ArrowDownLeft, Wallet, AlertCircle, 
  Clock, Bell, CheckCircle2, Send, Calendar, RefreshCw 
} from 'lucide-react';

export default function Dashboard() {
  const {
    currentUser, expenses, settlements, paymentRequests,
    activityLogs, users, getCurrencySymbol, updateRequestStatus, sendReminder, refreshData
  } = useSplitEasy();

  const [reminderLoadingId, setReminderLoadingId] = useState<string | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  if (!currentUser) return null;

  // Compute overall balances
  const { totalYouOwe, totalYouAreOwed, netBalance } = calculateBalances(
    currentUser.id,
    expenses,
    settlements
  );

  const activeCurrencySymbol = getCurrencySymbol();

  // Filter requests
  const pendingRequests = paymentRequests.filter(
    r => r.status === 'pending'
  );

  const pendingReceived = pendingRequests.filter(
    r => r.targetUserId === currentUser.id
  );

  const pendingSent = pendingRequests.filter(
    r => r.requesterId === currentUser.id
  );

  const getUserName = (id: string) => {
    return users.find(u => String(u.id) === String(id))?.name || 'Unknown Member';
  };

  const getUserPhoto = (id: string) => {
    return users.find(u => String(u.id) === String(id))?.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80';
  };

  const handleSendReminderLocal = async (reqId: string) => {
    setReminderLoadingId(reqId);
    await sendReminder(reqId);
    setTimeout(() => {
      setReminderLoadingId(null);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 md:p-6 bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-2xl md:rounded-3xl text-white shadow-lg shadow-indigo-600/10">
        <div>
          <span className="text-[10px] md:text-xs font-semibold uppercase tracking-widest text-indigo-100">
            Welcome back
          </span>
          <h1 className="text-xl md:text-3xl font-extrabold tracking-tight mt-0.5 md:mt-1">
            Hi, {currentUser.name}!
          </h1>
          <p className="text-indigo-50 text-xs md:text-sm mt-0.5 md:mt-1 max-w-md">
            Pending settlements, balances, and shared group activities.
          </p>
        </div>
        <div className="mt-3 sm:mt-0 flex items-center gap-2.5 bg-white/10 backdrop-blur-sm p-2.5 md:p-3.5 rounded-xl md:rounded-2xl border border-white/10 self-start sm:self-auto">
          <img
            src={currentUser.profilePhotoUrl}
            alt={currentUser.name}
            className="w-9 h-9 md:w-11 md:h-11 rounded-xl object-cover border border-white/20"
          />
          <div>
            <div className="text-[10px] md:text-xs font-medium text-indigo-100">Active Profile</div>
            <div className="text-xs md:text-sm font-bold">{currentUser.phoneNumber}</div>
          </div>
        </div>
      </div>

      {/* Financial Overview Grid */}
      <div className="grid grid-cols-3 gap-2 md:gap-5">
        {/* You Owe Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-3 md:p-6 bg-white border border-slate-200 rounded-2xl md:rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-2"
        >
          <div className="space-y-0.5 md:space-y-1">
            <span className="text-[9px] md:text-xs font-semibold text-gray-400 uppercase tracking-wider">You Owe</span>
            <div className="text-sm md:text-2xl font-bold text-rose-600">
              {activeCurrencySymbol} {totalYouOwe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="hidden md:block text-[11px] text-gray-400 font-medium">To be settled manually</div>
          </div>
          <div className="w-8 h-8 md:w-12 md:h-12 bg-rose-50 rounded-xl md:rounded-2xl flex items-center justify-center text-rose-500">
            <ArrowDownLeft className="w-4 h-4 md:w-6 md:h-6" />
          </div>
        </motion.div>

        {/* You Are Owed Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-3 md:p-6 bg-white border border-slate-200 rounded-2xl md:rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-2"
        >
          <div className="space-y-0.5 md:space-y-1">
            <span className="text-[9px] md:text-xs font-semibold text-gray-400 uppercase tracking-wider">Owed to You</span>
            <div className="text-sm md:text-2xl font-bold text-emerald-600">
              {activeCurrencySymbol} {totalYouAreOwed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="hidden md:block text-[11px] text-gray-400 font-medium">Awaiting confirmation</div>
          </div>
          <div className="w-8 h-8 md:w-12 md:h-12 bg-emerald-50 rounded-xl md:rounded-2xl flex items-center justify-center text-emerald-500">
            <ArrowUpRight className="w-4 h-4 md:w-6 md:h-6" />
          </div>
        </motion.div>

        {/* Net Balance Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-3 md:p-6 bg-indigo-600 border border-indigo-700 rounded-2xl md:rounded-3xl shadow-lg shadow-indigo-600/15 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-white"
        >
          <div className="space-y-0.5 md:space-y-1">
            <span className="text-[9px] md:text-xs font-semibold text-indigo-100 uppercase tracking-wider">Net Balance</span>
            <div className="text-sm md:text-2xl font-black">
              {netBalance >= 0 ? '+' : ''}{activeCurrencySymbol} {netBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="hidden md:block text-[11px] text-indigo-100/90 font-medium">
              {netBalance >= 0 ? 'Surplus position' : 'Deficit position'}
            </div>
          </div>
          <div className="w-8 h-8 md:w-12 md:h-12 bg-white/10 rounded-xl md:rounded-2xl flex items-center justify-center text-white">
            <Wallet className="w-4 h-4 md:w-6 md:h-6" />
          </div>
        </motion.div>
      </div>

      {/* Main Content Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
        
        {/* Middle Column: Payment Requests */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-indigo-600" />
              Pending Payment Requests
            </h3>
            <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-full">
              {pendingReceived.length + pendingSent.length} Open
            </span>
          </div>

          <div className="space-y-4">
            {/* RECEIVED REQUESTS */}
            {pendingReceived.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                  Requests Sent to You
                </h4>
                <div className="divide-y divide-gray-50">
                  {pendingReceived.map(req => (
                    <div key={req.id} className="pt-3 first:pt-0 pb-3 last:pb-0 flex items-start gap-3">
                      <img 
                        src={getUserPhoto(req.requesterId)} 
                        alt={getUserName(req.requesterId)} 
                        className="w-10 h-10 rounded-xl object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-gray-900 block truncate">
                            {getUserName(req.requesterId)}
                          </span>
                          <span className="font-black text-rose-600 text-sm whitespace-nowrap">
                            {activeCurrencySymbol} {req.amount.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 italic">
                          "{req.message || 'Requested split reimbursement'}"
                        </p>
                        
                        <div className="flex items-center gap-2 mt-3">
                          <button
                            onClick={() => updateRequestStatus(req.id, 'paid')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                          >
                            Mark as Paid
                          </button>
                          <button
                            onClick={() => updateRequestStatus(req.id, 'declined')}
                            className="bg-gray-100 hover:bg-gray-200 text-slate-600 text-[11px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                          >
                            Decline
                          </button>
                          <span className="text-[10px] text-gray-400 ml-auto font-mono">
                            {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SENT REQUESTS */}
            {pendingSent.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                  Requests You Sent
                </h4>
                <div className="divide-y divide-gray-50">
                  {pendingSent.map(req => (
                    <div key={req.id} className="pt-3 first:pt-0 pb-3 last:pb-0 flex items-start gap-2.5">
                      <img 
                        src={getUserPhoto(req.targetUserId)} 
                        alt={getUserName(req.targetUserId)} 
                        className="w-10 h-10 rounded-xl object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-gray-900 block truncate">
                            {getUserName(req.targetUserId)}
                          </span>
                          <span className="font-black text-emerald-600 text-sm whitespace-nowrap">
                            {activeCurrencySymbol} {req.amount.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          "{req.message || 'No additional notes'}"
                        </p>
                        
                        <div className="flex items-center justify-between mt-2.5">
                          <button
                            onClick={() => handleSendReminderLocal(req.id)}
                            disabled={reminderLoadingId === req.id}
                            className="text-indigo-600 hover:text-indigo-700 font-bold text-[11px] flex items-center gap-1 border border-indigo-100 px-2 py-1 rounded-md bg-indigo-50/50 hover:bg-indigo-50 active:scale-95 disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            {reminderLoadingId === req.id ? 'Sending...' : 'Send Reminder'}
                          </button>
                          <span className="text-[10px] text-gray-400 font-mono">
                            Sent {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pendingReceived.length === 0 && pendingSent.length === 0 && (
              <div className="p-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                <AlertCircle className="w-8 h-8 text-slate-350 mx-auto mb-2" />
                <h5 className="font-bold text-sm text-slate-700">No Pending Requests</h5>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  You are completely caught up! Any new settlement request sent or received will appear here.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Activity Timeline */}
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-500" />
              Recent Activity
            </h3>
            <span className="text-xs text-gray-400 flex items-center gap-1 font-medium">
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
              Live Updated
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm overflow-hidden min-h-[200px] md:min-h-[300px]">
            {activityLogs.length > 0 ? (
              <div className="relative border-l border-slate-150 pl-4 space-y-6">
                {activityLogs.slice(0, 7).map((log, idx) => {
                  let badgeColor = 'bg-indigo-650';
                  if (log.type === 'expense_deleted') badgeColor = 'bg-rose-500';
                  if (log.type === 'reminder_sent') badgeColor = 'bg-amber-500';
                  if (log.type === 'payment_requested') badgeColor = 'bg-blue-500';
                  if (log.type === 'system_alert') badgeColor = 'bg-indigo-900';

                  return (
                    <motion.div 
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      key={log.id} 
                      className="relative text-sm"
                    >
                      {/* Circle indicator */}
                      <span className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border border-white ring-4 ring-white ${badgeColor}`}></span>
                      
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs text-gray-400 font-mono flex items-center gap-1 font-medium">
                          <Calendar className="w-3 h-3" />
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <p className="text-gray-700 font-medium text-xs mt-1.5 leading-relaxed">
                        {log.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                <AlertCircle className="w-8 h-8 text-gray-200 mb-2" />
                <h5 className="font-semibold text-xs text-gray-500">No activity logged yet</h5>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

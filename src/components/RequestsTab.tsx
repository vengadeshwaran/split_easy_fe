import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, CheckCircle, Clock, Ban, Plus, User, AlertCircle, 
  HelpCircle, Sparkles, MessageCircle, DollarSign, RefreshCcw, Smile 
} from 'lucide-react';

export default function RequestsTab() {
  const {
    currentUser, paymentRequests, users, groups, expenses,
    requestMoney, updateRequestStatus, sendReminder, getCurrencySymbol, resolveUserName, refreshData
  } = useSplitEasy();

  const [showRequestModal, setShowRequestModal] = useState(false);

  useEffect(() => {
    refreshData();
  }, []);
  const [targetUserId, setTargetUserId] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [reqError, setReqError] = useState('');
  const [reminderId, setReminderId] = useState<string | null>(null);

  if (!currentUser) return null;

  const activeCurrencySymbol = getCurrencySymbol();

  // Only show users this person has a real connection with
  const groupMemberIds = groups
    .filter(g => g.memberIds.includes(currentUser.id))
    .flatMap(g => g.memberIds)
    .filter(id => id !== currentUser.id);

  const expensePartnerIds = expenses
    .filter(e => e.participantIds.includes(currentUser.id))
    .flatMap(e => e.participantIds)
    .filter(id => id !== currentUser.id);

  const requestPartnerIds = paymentRequests
    .filter(r => r.requesterId === currentUser.id || r.targetUserId === currentUser.id)
    .flatMap(r => [r.requesterId, r.targetUserId])
    .filter(id => id !== currentUser.id);

  const connectedIds = new Set([...groupMemberIds, ...expensePartnerIds, ...requestPartnerIds]);
  const connectedUsers = users.filter(u => connectedIds.has(u.id));

  // Filter requests
  const myReceived = paymentRequests.filter(r => r.targetUserId === currentUser.id);
  const mySent = paymentRequests.filter(r => r.requesterId === currentUser.id);

  const getUserName = (id: string) => resolveUserName(id);
  const getUserPhoto = (id: string) => users.find(u => String(u.id) === String(id))?.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80';

  const handleCreateRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError('');

    if (!targetUserId) {
      setReqError('Please choose a recipient contact.');
      return;
    }

    const val = parseFloat(reqAmount);
    if (isNaN(val) || val <= 0) {
      setReqError('Please enter a valid request amount.');
      return;
    }

    try {
      await requestMoney(targetUserId, val, reqMessage);
      setTargetUserId('');
      setReqAmount('');
      setReqMessage('');
      setShowRequestModal(false);
    } catch (err: any) {
      setReqError(err.message || 'Payment request failed.');
    }
  };

  const triggerReminderLocal = async (reqId: string) => {
    setReminderId(reqId);
    await sendReminder(reqId);
    setTimeout(() => {
      setReminderId(null);
      alert("Bill reminder notification pushed successfully!");
    }, 550);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-950 tracking-tight">Payment Requests</h2>
          <p className="text-sm text-gray-500 mt-1">Request settlement repayments from friends or groups</p>
        </div>
        <button
          onClick={() => {
            setTargetUserId(connectedUsers[0]?.id || '');
            setShowRequestModal(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-indigo-650/15 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Request Money
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Received requests list */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-600 animate-pulse" />
            Requests Received ({myReceived.length})
          </h3>

          <div className="space-y-3.5">
            {myReceived.length > 0 ? (
              myReceived.map(req => (
                <div key={req.id} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm flex items-start gap-3.5 relative overflow-hidden">
                  <img 
                    src={getUserPhoto(req.requesterId)} 
                    alt={getUserName(req.requesterId)} 
                    className="w-11 h-11 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm text-gray-900">{getUserName(req.requesterId)}</h4>
                        <span className="text-[10px] text-gray-400 font-mono block mt-0.5">
                          Received {new Date(req.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="font-black text-rose-600 text-sm whitespace-nowrap">
                        {activeCurrencySymbol} {req.amount.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 mt-2 italic bg-gray-50 p-2.5 rounded-xl border border-gray-100/40">
                      "{req.message || 'Requested split reimbursement'}"
                    </p>

                    <div className="flex items-center gap-2 mt-4">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => updateRequestStatus(req.id, 'paid')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] px-3.5  py-1.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                          >
                            Mark Paid
                          </button>
                          <button
                            onClick={() => updateRequestStatus(req.id, 'declined')}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold text-[11px] px-3.5 py-1.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                          >
                            Decline
                          </button>
                        </>
                      ) : (
                        <span className={`text-[10px] font-bold py-0.5 px-2 rounded-full uppercase ${
                          req.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {req.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200 text-gray-400">
                <Smile className="w-8 h-8 text-gray-200 mx-auto mb-1.5" />
                <p className="text-xs">No pending requests sent to you.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sent requests list */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
            <Send className="w-4 h-4 text-indigo-600" />
            Requests Sent ({mySent.length})
          </h3>

          <div className="space-y-3.5">
            {mySent.length > 0 ? (
              mySent.map(req => (
                <div key={req.id} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm flex items-start gap-3.5 relative overflow-hidden">
                  <img 
                    src={getUserPhoto(req.targetUserId)} 
                    alt={getUserName(req.targetUserId)} 
                    className="w-11 h-11 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-sm text-gray-900">{getUserName(req.targetUserId)}</h4>
                        <span className="text-[10px] text-gray-400 font-mono block mt-0.5">
                          Sent {new Date(req.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="font-black text-emerald-600 text-sm whitespace-nowrap">
                        {activeCurrencySymbol} {req.amount.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 mt-2 truncate max-w-[200px] sm:max-w-xs">
                      "{req.message || 'No message added'}"
                    </p>

                    <div className="flex items-center justify-between mt-4">
                      <span className={`text-[10px] font-bold py-0.5 px-2 rounded-full uppercase ${
                        req.status === 'paid' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : req.status === 'declined'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {req.status}
                      </span>

                      {req.status === 'pending' && (
                        <button
                          onClick={() => triggerReminderLocal(req.id)}
                          disabled={reminderId === req.id}
                          className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 font-bold text-[10px] py-1 px-3 rounded-lg active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                        >
                          {reminderId === req.id ? 'Pushing...' : 'Send Reminder'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200 text-gray-400">
                <HelpCircle className="w-8 h-8 text-gray-200 mx-auto mb-1.5" />
                <p className="text-xs">You haven't requested any custom payouts from contacts yet.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* REQUEST PAYMENT MODAL */}
      <AnimatePresence>
        {showRequestModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Request Money</h3>
                  <p className="text-[11px] text-indigo-100">Establish custom split prompts to speed settlements</p>
                </div>
                <button 
                  onClick={() => setShowRequestModal(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {reqError && (
                <div className="mx-5 mt-4 p-3 bg-rose-50 text-rose-600 text-[11px] font-bold rounded-lg border border-rose-100">
                  {reqError}
                </div>
              )}

              <form onSubmit={handleCreateRequestSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Target Member / Contact</label>
                  <select
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-505 focus:ring-indigo-500"
                  >
                    {connectedUsers.length > 0 ? (
                      connectedUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.phoneNumber})</option>
                      ))
                    ) : (
                      <option value="" disabled>No connected members yet — join a group first</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Request Amount ({activeCurrencySymbol})</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="0.00"
                    value={reqAmount}
                    onChange={(e) => setReqAmount(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Custom Message / Request Prompt</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Please clear your rent share for this month!"
                    value={reqMessage}
                    onChange={(e) => setReqMessage(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="p-3.5 bg-gray-50 rounded-2xl flex items-start gap-2.5 text-gray-500 text-[10px]">
                  <AlertCircle className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  <div>
                    This creates an interactive transaction tracker card. Your friend will be alerted and can instantly confirm manual payments.
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2 flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Transmit Payment Request
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

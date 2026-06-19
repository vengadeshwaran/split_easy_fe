import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { calculateGroupBalances } from '../utils/balanceCalculator';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Users, MessageSquare, Trash, Settings,
  ChevronRight, Calendar, User, CreditCard, DollarSign,
  Percent, Hash, FileCheck, ArrowLeft, Send, Sparkles, CheckCircle, EyeOff
} from 'lucide-react';

export default function GroupsTab() {
  const {
    currentUser, groups, expenses, settlements, users, splitPermissions,
    createGroup, deleteGroup, leaveGroup, createExpense,
    deleteExpense, getCurrencySymbol, resolveUserName, sendManualReminder, markAsPaid, refreshData
  } = useSplitEasy();

  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  useEffect(() => {
    refreshData();
  }, []);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showCreateExpenseModal, setShowCreateExpenseModal] = useState(false);

  // Create Group Form States
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupType, setGroupType] = useState<'friends' | 'family' | 'office' | 'trip' | 'roommates'>('friends');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [groupImage, setGroupImage] = useState('');

  // Create Expense Form States
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Food');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expNotes, setExpNotes] = useState('');
  const [expSplitType, setExpSplitType] = useState<'equal' | 'percentage' | 'shares' | 'custom'>('equal');
  const [expPaidById, setExpPaidById] = useState(currentUser?.id || '');
  const [expSplitInput, setExpSplitInput] = useState<Record<string, string>>({}); // Temporary inputs
  const [expenseError, setExpenseError] = useState('');

  if (!currentUser) return null;

  const activeCurrencySymbol = getCurrencySymbol();

  // Filter groups where current user is a member
  const myGroups = groups.filter(g => g.memberIds.includes(currentUser.id));
  const activeGroup = groups.find(g => g.id === activeGroupId);

  const getUserName = (id: string) => resolveUserName(id);
  const getUserPhoto = (id: string) => users.find(u => String(u.id) === String(id))?.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80';

  const groupExpenses = expenses.filter(e => e.groupId === activeGroupId);

  // Group calculations
  const groupMBalances = activeGroup 
    ? calculateGroupBalances(activeGroup.id, activeGroup.memberIds, expenses, settlements)
    : [];

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    try {
      const newId = await createGroup(
        groupName, 
        groupDesc, 
        groupType, 
        selectedMemberIds, 
        groupImage || undefined
      );
      setGroupName('');
      setGroupDesc('');
      setGroupType('friends');
      setSelectedMemberIds([]);
      setGroupImage('');
      setShowCreateGroupModal(false);
      setActiveGroupId(newId);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSelectMember = (userId: string) => {
    setSelectedMemberIds(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  // Dynamic values based on selectedSplitType
  const handleSplitTypeChange = (type: any) => {
    setExpSplitType(type);
    setExpenseError('');
    if (!activeGroup) return;

    const initialInputs: Record<string, string> = {};
    activeGroup.memberIds.forEach(mId => {
      if (type === 'percentage') {
        initialInputs[mId] = Math.round(100 / activeGroup.memberIds.length).toString();
      } else if (type === 'shares') {
        initialInputs[mId] = '1';
      } else if (type === 'custom') {
        initialInputs[mId] = '';
      }
    });
    setExpSplitInput(initialInputs);
  };

  const handleCreateExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError('');
    if (!activeGroup) return;

    const parsedAmount = parseFloat(expAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setExpenseError('Please enter a valid expense amount.');
      return;
    }

    if (!expTitle.trim()) {
      setExpenseError('Please enter an expense title.');
      return;
    }

    const memberIds = activeGroup.memberIds;
    let finalSplitDetails: Record<string, number> = {};

    // Calculate Split Details
    if (expSplitType === 'equal') {
      const share = parsedAmount / memberIds.length;
      memberIds.forEach(mId => {
        finalSplitDetails[mId] = parseFloat(share.toFixed(2));
      });
    } else if (expSplitType === 'percentage') {
      let totalPercent = 0;
      memberIds.forEach(mId => {
        const val = parseFloat(expSplitInput[mId]) || 0;
        totalPercent += val;
        finalSplitDetails[mId] = parseFloat(((parsedAmount * val) / 100).toFixed(2));
      });

      if (Math.abs(totalPercent - 100) > 0.1) {
        setExpenseError(`Percentages must add up to exactly 100%. Current sum: ${totalPercent}%`);
        return;
      }
    } else if (expSplitType === 'shares') {
      let totalShares = 0;
      memberIds.forEach(mId => {
        const val = parseFloat(expSplitInput[mId]) || 0;
        totalShares += val;
      });

      if (totalShares <= 0) {
        setExpenseError('Total shares count must be greater than zero.');
        return;
      }

      memberIds.forEach(mId => {
        const val = parseFloat(expSplitInput[mId]) || 0;
        finalSplitDetails[mId] = parseFloat(((parsedAmount * val) / totalShares).toFixed(2));
      });
    } else if (expSplitType === 'custom') {
      let sumAmount = 0;
      memberIds.forEach(mId => {
        const val = parseFloat(expSplitInput[mId]) || 0;
        sumAmount += val;
        finalSplitDetails[mId] = val;
      });

      if (Math.abs(sumAmount - parsedAmount) > 0.5) {
        setExpenseError(`Splits sum (${activeCurrencySymbol} ${sumAmount.toFixed(2)}) must equal Total Amount (${activeCurrencySymbol} ${parsedAmount.toFixed(2)}).`);
        return;
      }
    }

    try {
      await createExpense({
        title: expTitle,
        amount: parsedAmount,
        category: expCategory,
        notes: expNotes,
        date: expDate,
        paidById: expPaidById,
        groupId: activeGroup.id,
        splitType: expSplitType,
        participantIds: memberIds,
        splitDetails: finalSplitDetails,
        settlementStatus: 'pending'
      });

      // Clear Form
      setExpTitle('');
      setExpAmount('');
      setExpCategory('Food');
      setExpNotes('');
      setShowCreateExpenseModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  // Quick Settle directly inside group
  const handleSettleDebtInGroup = async (debtorId: string, creditorId: string, amount: number) => {
    const confirmation = window.confirm(`Confirm marking manual settlement of ${activeCurrencySymbol} ${amount.toFixed(2)} from ${getUserName(debtorId)} to ${getUserName(creditorId)}?`);
    if (confirmation) {
      // Find a pending expense in the group where debtor owes creditor to tie it up, if any
      const relatedExp = groupExpenses.find(e => e.paidById === creditorId && e.splitDetails[debtorId] > 0 && e.settlementStatus !== 'paid');
      
      await markAsPaid(
        relatedExp?.id || 'manual_group_settlement',
        debtorId,
        creditorId,
        amount,
        `Settle Group Debts via quick panel`
      );
    }
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {!activeGroup ? (
          // GROUP LIST PANEL
          <motion.div 
            key="group-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-gray-950 tracking-tight">Group Splits</h2>
                <p className="text-sm text-gray-500 mt-1">Split rent, trips, or group grocery budgets easily</p>
              </div>
              <button
                onClick={() => setShowCreateGroupModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 font-bold text-xs text-white px-4 py-2.5 rounded-xl shadow-md shadow-indigo-650/15 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Group
              </button>
            </div>

            {myGroups.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {myGroups.map(g => {
                  const groupExps = expenses.filter(e => e.groupId === g.id);
                  const totalGrpExp = groupExps.reduce((acc, curr) => acc + curr.amount, 0);

                  return (
                    <motion.div
                      whileHover={{ y: -3, shadow: 'lg' }}
                      key={g.id}
                      onClick={() => setActiveGroupId(g.id)}
                      className="p-6 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-4">
                        <img 
                          src={g.profileImageUrl} 
                          alt={g.name} 
                          className="w-14 h-14 rounded-2xl object-cover shadow-inner"
                        />
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 py-0.5 px-2 rounded-full">
                            {g.type}
                          </span>
                          <h3 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors mt-1">
                            {g.name}
                          </h3>
                          <p className="text-xs text-gray-400 mt-0.5 font-medium">
                            {g.memberIds.length} members • {groupExps.length} bills split
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-semibold text-gray-400">Total Spent</div>
                        <div className="font-extrabold text-sm text-gray-900 mt-0.5">
                          {activeCurrencySymbol} {totalGrpExp.toLocaleString()}
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-300 ml-auto mt-2 transition-transform group-hover:translate-x-1" />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="p-14 text-center bg-white border border-gray-100 rounded-3xl shadow-sm">
                <Users className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <h4 className="font-bold text-lg text-gray-700">No Groups Found</h4>
                <p className="text-xs text-gray-400 max-w-sm mx-auto mt-1">
                  You are not a member of any expense group yet. Create your first Group right away to start tracking splits.
                </p>
                <button
                  onClick={() => setShowCreateGroupModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow mt-5"
                >
                  Create Group
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          // SINGLE GROUP ACTIVE PANEL
          <motion.div 
            key="single-group"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Group Header Back Row */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveGroupId(null)}
                className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-600 active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full uppercase">
                  Back to Groups
                </span>
                <h3 className="font-extrabold text-gray-900 text-lg">{activeGroup.name}</h3>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => {
                    if (window.confirm("Are you sure you want to leave this Group?")) {
                      leaveGroup(activeGroup.id);
                      setActiveGroupId(null);
                    }
                  }}
                  className="bg-gray-100 hover:bg-gray-200 text-xs font-bold text-rose-600 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                >
                  Leave Group
                </button>
                {activeGroup.adminIds.includes(currentUser.id) && (
                  <button
                    onClick={() => {
                      if (window.confirm("Confirm DELETE entire Group? All associated expenses splits will be destroyed!")) {
                        deleteGroup(activeGroup.id);
                        setActiveGroupId(null);
                      }
                    }}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Banner Meta details */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img 
                  src={activeGroup.profileImageUrl} 
                  alt={activeGroup.name} 
                  className="w-16 h-16 rounded-2xl object-cover shadow-inner"
                />
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 leading-none">{activeGroup.name}</h2>
                  <p className="text-xs text-gray-500 mt-1 max-w-md">{activeGroup.description || 'No description added yet.'}</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="bg-indigo-50/50 border border-indigo-100/30 p-4 rounded-2xl text-center min-w-[110px]">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-indigo-600">Spent</div>
                  <div className="text-lg font-black text-indigo-800 mt-1">
                    {activeCurrencySymbol} {groupExpenses.reduce((acc, c) => acc + c.amount, 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-amber-50/50 border border-amber-100/30 p-4 rounded-2xl text-center min-w-[110px]">
                  <div className="text-[10px] uppercase tracking-wider font-bold text-amber-600">Splits</div>
                  <div className="text-lg font-black text-amber-800 mt-1">
                    {groupExpenses.length} bills
                  </div>
                </div>
              </div>
            </div>

            {/* Group Workspace sub grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Settlement balances / Debtor-Creditor lists */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white border border-gray-100 rounded-3xl p-5 space-y-4">
                  <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-600" />
                    Member Balances ({activeGroup.memberIds.length})
                  </h4>

                  {/* Member stats list */}
                  <div className="space-y-3.5">
                    {groupMBalances.map(mb => {
                      const amountStr = `${activeCurrencySymbol} ${Math.abs(mb.net).toFixed(2)}`;
                      return (
                        <div key={mb.userId} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-2.5">
                            <img 
                              src={getUserPhoto(mb.userId)} 
                              alt={getUserName(mb.userId)} 
                              className="w-10 h-10 rounded-xl object-cover"
                            />
                            <div>
                              <div className="font-bold text-xs text-gray-800 flex items-center gap-1">
                                {getUserName(mb.userId)}
                                {mb.userId === currentUser.id && (
                                  <span className="text-[9px] bg-indigo-100 text-indigo-850 font-bold px-1.5 py-0.5 rounded-full">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-gray-400">
                                {activeGroup.adminIds.includes(mb.userId) ? 'Admin' : 'Member'}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            {mb.net === 0 ? (
                              <span className="text-[10px] font-bold text-gray-400">Settled</span>
                            ) : mb.net > 0 ? (
                              <div className="text-[10px] text-emerald-600 font-bold">
                                Owed: <span className="font-extrabold text-xs">{amountStr}</span>
                              </div>
                            ) : (
                              <div className="text-[10px] text-rose-600 font-bold">
                                Owes: <span className="font-extrabold text-xs">{amountStr}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Direct Debts Simplification */}
                <div className="bg-white border border-gray-100 rounded-3xl p-5 space-y-3.5">
                  <h4 className="font-bold text-gray-950 text-sm flex items-center gap-1.5">
                    <Settings className="w-4 h-4 text-indigo-600" />
                    Actionable Debts
                  </h4>
                  <p className="text-[11px] text-gray-400">
                    Direct paths to minimize debts between fellow group participants.
                  </p>

                  <div className="space-y-3">
                    {/* Compute direct net relationships */}
                    {activeGroup.memberIds.map(mDebtor => {
                      const dBal = groupMBalances.find(b => b.userId === mDebtor);
                      if (!dBal || dBal.net >= 0) return null; // Debtor owes money (net < 0)

                      // Find a creditor to pay back (net > 0)
                      const creditor = groupMBalances.find(b => b.userId !== mDebtor && b.net > 0);
                      if (!creditor) return null;

                      const amountToPay = Math.min(Math.abs(dBal.net), creditor.net);
                      if (amountToPay < 0.1) return null;

                      return (
                        <div key={`${mDebtor}_owes_${creditor.userId}`} className="p-3 bg-gray-50 rounded-xl space-y-2">
                          <div className="text-xs text-gray-700 font-medium">
                            <strong className="text-gray-900">{getUserName(mDebtor)}</strong> owes <strong className="text-gray-900">{getUserName(creditor.userId)}</strong>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="font-black text-xs text-gray-900">
                              {activeCurrencySymbol} {amountToPay.toFixed(2)}
                            </span>

                            {(splitPermissions.allCanSettleUp || mDebtor === currentUser.id || activeGroup.adminIds.includes(currentUser.id)) ? (
                              <button
                                onClick={() => handleSettleDebtInGroup(mDebtor, creditor.userId, amountToPay)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-1 px-2.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                              >
                                Settle Up
                              </button>
                            ) : (
                              <span className="text-[10px] text-gray-400 font-medium italic">Awaiting</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Group Splits Bills & Recents history */}
              <div className="lg:col-span-8 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                    <CreditCard className="w-4.5 h-4.5 text-indigo-600" />
                    Group Splits Audit ({groupExpenses.length})
                  </h3>

                  <button
                    onClick={() => {
                      setExpPaidById(currentUser.id);
                      setExpAmount('');
                      setExpTitle('');
                      setExpNotes('');
                      handleSplitTypeChange('equal');
                      setShowCreateExpenseModal(true);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Bill Split
                  </button>
                </div>

                <div className="space-y-4">
                  {groupExpenses.length > 0 ? (
                    groupExpenses.map(exp => (
                      <div key={exp.id} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm space-y-4 relative overflow-hidden">
                        
                        {/* Upper row header */}
                        <div className="flex items-start justify-between">
                          <div className="flex gap-3">
                          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center font-bold text-lg text-indigo-600 select-none">
                              💰
                            </div>
                            <div>
                              <h4 className="font-bold text-sm text-gray-900 leading-snug">{exp.title}</h4>
                              <p className="text-[11px] text-gray-400 font-medium flex items-center gap-1 mt-0.5">
                                <Calendar className="w-3 h-3" /> {exp.date} • Paid by {getUserName(exp.paidById)}
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-xs font-semibold text-gray-400">Amount</div>
                            <div className="font-black text-sm text-gray-900 mt-0.5">
                              {activeCurrencySymbol} {exp.amount.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {/* Mid Row: Splitting configurations with per-user Mark as Paid */}
                        {(splitPermissions.allCanViewAmounts || exp.paidById === currentUser.id || activeGroup?.adminIds.includes(currentUser.id)) ? (
                          <div className="bg-gray-50/50 p-3 rounded-2xl animate-fade-in">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Split Division ({exp.splitType})</div>
                            <div className="space-y-1.5">
                              {exp.participantIds.map(pId => {
                                const pAmt = exp.splitDetails[pId] || 0;
                                const isPayer = pId === exp.paidById;
                                const isSettled = isPayer || settlements.some(
                                  s => s.expenseId === exp.id && s.payerId === pId && s.status === 'paid'
                                );
                                const canMarkPaid =
                                  !splitPermissions.organizerOnlyMarkPaid ||
                                  activeGroup.adminIds.includes(currentUser.id) ||
                                  exp.paidById === currentUser.id ||
                                  pId === currentUser.id;

                                return (
                                  <div key={pId} className="flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-white/70 transition-colors">
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={getUserPhoto(pId)}
                                        alt={getUserName(pId)}
                                        className="w-6 h-6 rounded-full object-cover shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <div className="text-[10px] text-gray-500 font-semibold truncate">{getUserName(pId)}</div>
                                        <div className="text-[11px] font-extrabold text-gray-800">{activeCurrencySymbol} {pAmt.toFixed(2)}</div>
                                      </div>
                                    </div>

                                    {isPayer ? (
                                      <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full shrink-0">Paid Bill</span>
                                    ) : isSettled ? (
                                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                                        <CheckCircle className="w-3 h-3" /> Paid
                                      </span>
                                    ) : canMarkPaid ? (
                                      <button
                                        onClick={() => markAsPaid(exp.id, pId, exp.paidById, pAmt, 'Marked as paid by organizer')}
                                        className="text-[9px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 rounded-full active:scale-95 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                                      >
                                        <CheckCircle className="w-3 h-3" /> Mark Paid
                                      </button>
                                    ) : (
                                      <span className="text-[9px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full shrink-0">Unpaid</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="bg-gray-50/50 p-3 rounded-2xl text-[10px] text-gray-400 italic flex items-center gap-1.5">
                            <EyeOff className="w-3.5 h-3.5" />
                            Split amounts visible to organizer only
                          </div>
                        )}

                        {/* Bottom Actions footer */}
                        <div className="flex items-center justify-between border-t border-gray-50 pt-3 text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold py-0.5 px-2 rounded-full uppercase ${
                              exp.settlementStatus === 'paid' 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : exp.settlementStatus === 'partially_paid' 
                                ? 'bg-amber-100 text-amber-800' 
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                              {exp.settlementStatus.replace('_', ' ')}
                            </span>
                            
                            {exp.notes && (
                              <p className="text-[11px] text-gray-400 italic truncate max-w-xs sm:max-w-md">
                                "{exp.notes}"
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {exp.settlementStatus !== 'paid' && exp.paidById === currentUser.id && (
                              <button
                                onClick={async () => {
                                  const nonPayers = exp.participantIds.filter(p => p !== exp.paidById);
                                  for (const p of nonPayers) {
                                    await sendManualReminder(p, exp.id);
                                  }
                                  alert("Reimbursement reminder successfully broadcasted to participants!");
                                }}
                                className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" />
                                Remind All
                              </button>
                            )}

                            {(!splitPermissions.organizerOnlyMarkPaid || activeGroup.adminIds.includes(currentUser.id) || exp.paidById === currentUser.id) && (
                              <button
                                onClick={() => {
                                  if (window.confirm("Delete this split expense entry permanently?")) {
                                    deleteExpense(exp.id);
                                  }
                                }}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-500 font-bold p-1.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    ))
                  ) : (
                    <div className="p-10 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                      <CreditCard className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <h4 className="font-bold text-sm text-gray-700">No Spent Splits Registered</h4>
                      <p className="text-xs text-gray-400 max-w-xs mx-auto mt-1">
                        Any receipts or trip expenditures divided within this group will show up here. Add a bill split to initiate tracking.
                      </p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE GROUP OVERLAY MODAL */}
      <AnimatePresence>
        {showCreateGroupModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-100"
            >
              <div className="p-6 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-lg">Create New Group</h3>
                  <p className="text-xs text-indigo-100 mt-0.5">Settle roommate rent or split vacation budgets</p>
                </div>
                <button 
                  onClick={() => setShowCreateGroupModal(false)}
                  className="w-8 h-8 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center active:scale-90 transition-all font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateGroup} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">Group Type</label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {(['friends', 'family', 'office', 'trip', 'roommates'] as const).map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setGroupType(type)}
                        className={`py-1.5 px-1.5 text-[10px] font-bold rounded-lg border text-center transition-all cursor-pointer capitalize ${
                          groupType === type 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                            : 'bg-white border-gray-100 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">Group Target Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dubai Getaway 2026, 4B Rent split"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">Description (Optional)</label>
                  <textarea
                    placeholder="Add brief details about the split objectives"
                    rows={2}
                    value={groupDesc}
                    onChange={(e) => setGroupDesc(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">Group Banner Image Link</label>
                  <input
                    type="url"
                    placeholder="Place Unsplash, or public photo direct link..."
                    value={groupImage}
                    onChange={(e) => setGroupImage(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5">
                    Select Member Contacts ({selectedMemberIds.length} Added)
                  </label>
                  <div className="max-h-[140px] overflow-y-auto border border-gray-100 rounded-xl p-2.5 space-y-1.5 divide-y divide-gray-50">
                    {users.filter(u => u.id !== currentUser.id).map(user => (
                      <div 
                        key={user.id} 
                        onClick={() => toggleSelectMember(user.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                          selectedMemberIds.includes(user.id) ? 'bg-indigo-50/50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img 
                            src={user.profilePhotoUrl} 
                            alt={user.name} 
                            className="w-7 h-7 rounded-lg object-cover"
                          />
                          <span className="text-xs font-bold text-gray-700">{user.name}</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.includes(user.id)}
                          readOnly
                          className="rounded text-indigo-600 focus:ring-indigo-500 pointer-events-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center block"
                >
                  Create & Assemble Group
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE EXPENSE MODAL */}
      <AnimatePresence>
        {activeGroup && showCreateExpenseModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Add Bill Split</h3>
                  <p className="text-[11px] text-indigo-100">Distribute expenses using standard split types</p>
                </div>
                <button 
                  onClick={() => setShowCreateExpenseModal(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {expenseError && (
                <div className="mx-5 mt-4 p-3 bg-rose-50 text-rose-600 text-[11px] font-bold rounded-lg border border-rose-100">
                  {expenseError}
                </div>
              )}

              <form onSubmit={handleCreateExpenseSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                
                {/* Upper Grid basic parameters */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Expense Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Carrefour groceries"
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Total Amount ({activeCurrencySymbol})</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Paid By</label>
                    <select
                      value={expPaidById}
                      onChange={(e) => setExpPaidById(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      {activeGroup.memberIds.map(mId => (
                        <option key={mId} value={mId}>{getUserName(mId)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Category</label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      {['Food', 'Rent', 'Taxi', 'Groceries', 'Shopping', 'Travel', 'Utilities', 'Other'].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Split Type selectors */}
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Split Type</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { type: 'equal', icon: FileCheck, name: 'Equal' },
                      { type: 'percentage', icon: Percent, name: 'Percent' },
                      { type: 'shares', icon: Hash, name: 'Shares' },
                      { type: 'custom', icon: DollarSign, name: 'Custom' }
                    ].map(st => {
                      const Icon = st.icon;
                      return (
                        <button
                          key={st.type}
                          type="button"
                          onClick={() => handleSplitTypeChange(st.type)}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                            expSplitType === st.type 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-650/15' 
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-[10px] font-bold">{st.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic splitting parameters per member */}
                <div className="space-y-2 border-t border-gray-50 pt-3">
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {expSplitType === 'equal' 
                      ? 'SPLITTING EQUALLY' 
                      : expSplitType === 'percentage' 
                      ? 'SPECIFY INDIVIDUAL PERCENTAGES' 
                      : expSplitType === 'shares' 
                      ? 'SPECIFY INDIVIDUAL SHARES COUNT' 
                      : 'SPECIFY CUSTOM AMOUNT PER PERSON'}
                  </span>

                  <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                    {activeGroup.memberIds.map(mId => {
                      const isSelf = mId === currentUser.id;
                      return (
                        <div key={mId} className="flex items-center justify-between p-2 border border-gray-50 rounded-xl bg-gray-50/20">
                          <div className="flex items-center gap-2">
                            <img 
                              src={getUserPhoto(mId)} 
                              alt={getUserName(mId)} 
                              className="w-7 h-7 rounded-lg object-cover"
                            />
                            <span className="text-xs font-bold text-gray-700">{getUserName(mId)}</span>
                          </div>

                          {expSplitType === 'equal' ? (
                            <span className="text-xs font-bold text-gray-400">
                              {/* Show estimated split */}
                              {activeCurrencySymbol} {(parseFloat(expAmount) ? (parseFloat(expAmount) / activeGroup.memberIds.length).toFixed(2) : '0.00')}
                            </span>
                          ) : (
                            <div className="relative">
                              <input
                                type="number"
                                step="any"
                                value={expSplitInput[mId] || ''}
                                placeholder={expSplitType === 'custom' ? '0.00' : '0'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setExpSplitInput(prev => ({ ...prev, [mId]: val }));
                                }}
                                className="w-20 pl-2 pr-6 py-1 text-right text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold"
                              />
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400">
                                {expSplitType === 'percentage' ? '%' : expSplitType === 'shares' ? 'sh.' : activeCurrencySymbol}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Expense Notes / Receipts (Optional)</label>
                  <textarea
                    placeholder="Provide incidentals description... e.g. receipt #0981"
                    rows={2}
                    value={expNotes}
                    onChange={(e) => setExpNotes(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2"
                >
                  Confirm & Split Bill
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

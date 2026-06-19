import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { calculateBalances } from '../utils/balanceCalculator';
import { phonesMatch, phoneDigits } from '../utils/phone';
import { fetchAllUsers } from '../lib/contactsApi';
import type { UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, UserPlus, Search, Plus, Send, Phone, Mail,
  ArrowLeft, Bell, DollarSign, Receipt, Settings, Check,
  UserPlus2, AlertCircle, TrendingUp, TrendingDown, Smile, X, Trash2
} from 'lucide-react';

export default function FriendsTab() {
  const {
    currentUser, users, contacts, expenses, settlements,
    addContact, removeContact, markAsPaid, createExpense, getCurrencySymbol,
    sendManualReminder, refreshData
  } = useSplitEasy();

  const [activeFriendId, setActiveFriendId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [allDbUsers, setAllDbUsers] = useState<UserProfile[]>([]);
  const [userSearchResults, setUserSearchResults] = useState<UserProfile[]>([]);
  const [phoneMatchedUser, setPhoneMatchedUser] = useState<UserProfile | null>(null);
  const [removedUserPhones, setRemovedUserPhones] = useState<Set<string>>(new Set());
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [showDirectExpenseModal, setShowDirectExpenseModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);

  // New Contact Form
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');

  // Direct Expense Form
  const [deTitle, setDeTitle] = useState('');
  const [deAmount, setDeAmount] = useState('');
  const [deCategory, setDeCategory] = useState('Dinner Split');
  const [dePaidBySelf, setDePaidBySelf] = useState(true);
  const [deSplitShare, setDeSplitShare] = useState('50'); // Default percentage split self/friend
  const [deNotes, setDeNotes] = useState('');
  const [deError, setDeError] = useState('');

  // Settle Form
  const [settleAmount, setSettleAmount] = useState('');
  const [settleNotes, setSettleNotes] = useState('');
  const [settleError, setSettleError] = useState('');

  // Load ALL registered users from DB on mount and refresh store data
  useEffect(() => {
    fetchAllUsers().then(setAllDbUsers).catch(() => {});
    refreshData();
  }, [currentUser?.id]);

  // Filter allDbUsers by search term (exclude already-in-contacts, self, and recently removed)
  useEffect(() => {
    const source = searchTerm.length >= 3
      ? allDbUsers.filter(u => {
          const q = searchTerm.toLowerCase();
          return (
            u.name.toLowerCase().includes(q) ||
            u.phoneNumber.includes(searchTerm) ||
            u.email.toLowerCase().includes(q) ||
            String(u.id).includes(searchTerm)
          );
        })
      : allDbUsers;

    const filtered = source.filter(u =>
      u.id !== currentUser?.id &&
      !removedUserPhones.has(phoneDigits(u.phoneNumber)) &&
      !contacts.some(c =>
        phonesMatch(c.phoneNumber, u.phoneNumber) ||
        (c.email && u.email && c.email.toLowerCase() === u.email.toLowerCase())
      )
    );
    setUserSearchResults(filtered);
  }, [searchTerm, allDbUsers, contacts, currentUser?.id, removedUserPhones]);

  // Lookup registered user by phone number in Add Contact modal (local from allDbUsers)
  useEffect(() => {
    if (phoneDigits(newContactPhone).length < 7) { setPhoneMatchedUser(null); return; }
    const match = allDbUsers.find(u =>
      u.id !== currentUser?.id &&
      phonesMatch(u.phoneNumber, newContactPhone) &&
      !contacts.some(c => phonesMatch(c.phoneNumber, u.phoneNumber))
    );
    setPhoneMatchedUser(match || null);
  }, [newContactPhone, allDbUsers, contacts, currentUser?.id]);

  if (!currentUser) return null;

  const activeCurrencySymbol = getCurrencySymbol();

  // Calculate Balances
  const { friendBalances } = calculateBalances(currentUser.id, expenses, settlements);

  // Filter Contacts
  const searchDigits = phoneDigits(searchTerm);
  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (searchDigits.length >= 3 && phonesMatch(c.phoneNumber, searchTerm)) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const registeredContacts = filteredContacts.filter(c => c.isRegistered);
  const unregisteredContacts = filteredContacts.filter(c => !c.isRegistered);


  // Active Friend Stats
  const activeFriend = users.find(u => u.id === activeFriendId);
  const friendBal = friendBalances.find(b => b.friendId === activeFriendId);
  
  // Shared expenses with this 1-on-1 friend (only outside-groups splits OR group splits where only we two are involved, or simply direct splits)
  // Let's filter overall expenses where BOTH currentUser.id and activeFriendId are participants
  const sharedExpenses = expenses.filter(e => 
    e.participantIds.includes(currentUser.id) && 
    e.participantIds.includes(activeFriendId || '')
  );

  const handleAddContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactPhone.trim()) return;

    if (phoneMatchedUser) {
      // Add existing registered user as a contact
      addContact(phoneMatchedUser.name, phoneMatchedUser.phoneNumber, phoneMatchedUser.email);
    } else {
      if (!newContactName.trim()) return;
      addContact(newContactName, newContactPhone, newContactEmail);
    }
    setNewContactName('');
    setNewContactPhone('');
    setNewContactEmail('');
    setShowAddContactModal(false);
  };

  const handleInviteContact = (name: string) => {
    alert(`Mock Invitations dispatched successfully to ${name}! SMS invitation link sent.`);
  };

  const handleCreateDirectExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeError('');
    if (!activeFriendId) return;

    const amt = parseFloat(deAmount);
    if (isNaN(amt) || amt <= 0) {
      setDeError('Please enter a valid amount.');
      return;
    }

    if (!deTitle.trim()) {
      setDeError('Please enter a split title.');
      return;
    }

    // Determine splits based on % input
    const sharePercent = parseFloat(deSplitShare);
    if (isNaN(sharePercent) || sharePercent < 0 || sharePercent > 100) {
      setDeError('Share percentage must be between 0 and 100.');
      return;
    }

    const selfShare = (amt * sharePercent) / 100;
    const friendShare = amt - selfShare;

    const splitDetails = dePaidBySelf ? {
      [currentUser.id]: selfShare,
      [activeFriendId]: friendShare
    } : {
      [currentUser.id]: selfShare,
      [activeFriendId]: friendShare
    };

    try {
      await createExpense({
        title: deTitle,
        amount: amt,
        category: deCategory,
        notes: deNotes,
        date: new Date().toISOString().split('T')[0],
        paidById: dePaidBySelf ? currentUser.id : activeFriendId,
        groupId: null, // Split outside group
        splitType: 'custom',
        participantIds: [currentUser.id, activeFriendId],
        splitDetails,
        settlementStatus: 'pending'
      });

      setDeTitle('');
      setDeAmount('');
      setDeNotes('');
      setShowDirectExpenseModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSettleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettleError('');
    if (!activeFriendId || !friendBal) return;

    const val = parseFloat(settleAmount);
    if (isNaN(val) || val <= 0) {
      setSettleError('Please enter a valid amount.');
      return;
    }

    const maxOwed = Math.abs(friendBal.net);
    if (val > maxOwed + 0.05 && friendBal.net < 0) {
      const confirmExceed = window.confirm(`You are paying ${activeCurrencySymbol} ${val.toFixed(2)} which exceeds what you owe ${activeFriend?.name} (${activeCurrencySymbol} ${maxOwed.toFixed(2)}). Continue?`);
      if (!confirmExceed) return;
    }

    try {
      // If friendBal.net < 0, we owe THEM money (payer = Us, payee = Friend)
      // If friendBal.net > 0, they owe US money. If we are marking that we paid them/reimbursed, payer = Friend, payee = Us
      const payerId = friendBal.net < 0 ? currentUser.id : activeFriendId;
      const payeeId = friendBal.net < 0 ? activeFriendId : currentUser.id;

      // Find an open expense split between us to resolve
      const openExp = sharedExpenses.find(e => e.paidById === payeeId && e.settlementStatus !== 'paid');

      await markAsPaid(
        openExp?.id || 'direct_payment_settlement',
        payerId,
        payeeId,
        val,
        settleNotes || 'Settle 1-on-1 remaining debt balance'
      );

      setSettleAmount('');
      setSettleNotes('');
      setShowSettleModal(false);
    } catch (err: any) {
      setSettleError(err.message || 'Settlement failed.');
    }
  };

  const getUserPhoto = (id: string) => {
    return users.find(u => String(u.id) === String(id))?.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80';
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {!activeFriendId ? (
          // MAIN LIST OF CONTACTS & FRIENDS
          <motion.div
            key="contacts-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-gray-950 tracking-tight">Friends & Contacts</h2>
                <p className="text-sm text-gray-500 mt-1">Split taxi, dinner or shopping bills direct 1-to-1</p>
              </div>
              <button
                onClick={() => setShowAddContactModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 font-bold text-xs text-white px-4 py-2.5 rounded-xl shadow-md shadow-indigo-650/15 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap self-start"
              >
                <UserPlus className="w-4 h-4" />
                Add Contact
              </button>
            </div>

            {/* Sticky Search bar */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or mobile number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 text-sm border border-slate-200 bg-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 shadow-sm"
              />
            </div>

            {/* REGISTERED USERS SECTION */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <Smile className="w-4 h-4 text-indigo-600" />
                Registered Members
                <span className="ml-auto text-[10px] text-gray-300 normal-case font-medium">
                  {allDbUsers.length} users in SplitEasy
                </span>
              </h3>

              {registeredContacts.length > 0 || userSearchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {registeredContacts.map(c => {
                    const pairedUser = users.find(u =>
                      phonesMatch(u.phoneNumber, c.phoneNumber) ||
                      (c.email && u.email && u.email.toLowerCase() === c.email.toLowerCase())
                    );
                    if (!pairedUser) return null;
                    const bal = friendBalances.find(b => b.friendId === pairedUser.id);
                    const balNet = bal ? bal.net : 0;
                    return (
                      <motion.div
                        whileHover={{ y: -2 }}
                        key={c.id}
                        className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all relative group"
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Remove ${pairedUser.name} from your contacts?`)) {
                              setRemovedUserPhones(prev => new Set([...prev, phoneDigits(pairedUser.phoneNumber)]));
                              removeContact(c.id);
                            }
                          }}
                          className="absolute top-2 right-2 w-6 h-6 bg-gray-100 hover:bg-rose-100 text-gray-300 hover:text-rose-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10"
                          title="Remove contact"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => setActiveFriendId(pairedUser.id)}
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={pairedUser.profilePhotoUrl}
                              alt={pairedUser.name}
                              className="w-12 h-12 rounded-xl object-cover"
                            />
                            <div>
                              <h4 className="font-bold text-gray-900 text-sm">{pairedUser.name}</h4>
                              <p className="text-[11px] text-gray-400 font-mono mt-0.5">{pairedUser.phoneNumber}</p>
                              <p className="text-[10px] text-indigo-400 font-mono">ID: {pairedUser.id}</p>
                            </div>
                          </div>
                          <div className="text-right pr-6">
                            {balNet === 0 ? (
                              <span className="text-[11px] text-gray-400 font-bold bg-gray-50 px-2 py-0.5 rounded-full">Settled</span>
                            ) : balNet > 0 ? (
                              <div className="text-emerald-600 font-bold text-xs">
                                Owes you: <span className="font-extrabold">{activeCurrencySymbol} {balNet.toFixed(2)}</span>
                              </div>
                            ) : (
                              <div className="text-rose-600 font-bold text-xs">
                                You owe: <span className="font-extrabold">{activeCurrencySymbol} {Math.abs(balNet).toFixed(2)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Users found by phone/name search but not yet in contacts */}
                  {userSearchResults.map(u => (
                    <motion.div
                      whileHover={{ y: -2 }}
                      key={u.id}
                      className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={u.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80'}
                          alt={u.name}
                          className="w-12 h-12 rounded-xl object-cover"
                        />
                        <div>
                          <h4 className="font-bold text-gray-900 text-sm">{u.name}</h4>
                          <p className="text-[11px] text-gray-400 font-mono mt-0.5">{u.phoneNumber}</p>
                          <p className="text-[10px] text-indigo-400 font-mono">ID: {u.id}</p>
                          <span className="text-[10px] text-indigo-600 font-bold">Registered in SplitEasy</span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          addContact(u.name, u.phoneNumber, u.email);
                          setSearchTerm('');
                        }}
                        className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg cursor-pointer transition-all active:scale-95"
                      >
                        Add Friend
                      </button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-100">
                  <AlertCircle className="w-6 h-6 text-gray-300 mx-auto mb-1" />
                  <p className="text-xs">{searchTerm ? `No users match "${searchTerm}".` : 'No other registered users found.'}</p>
                </div>
              )}
            </div>

            {/* UNREGISTERED CONTACTS INVITES SECTION */}
            <div className="space-y-3 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <UserPlus2 className="w-4 h-4 text-gray-400" />
                Invite Friends from Contacts
              </h3>

              {unregisteredContacts.length > 0 ? (
                <div className="bg-white border border-gray-100 rounded-3xl divide-y divide-gray-50 shadow-sm overflow-hidden">
                  {unregisteredContacts.map(c => (
                    <div key={c.id} className="p-4 flex items-center justify-between hover:bg-gray-50/50 transition-colors group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center font-bold text-sm text-gray-500">
                          {c.name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-800 text-sm">{c.name}</h4>
                          <p className="text-xs text-gray-400 mt-0.5">{c.phoneNumber || c.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleInviteContact(c.name)}
                          className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 font-bold text-xs py-1.5 px-3 rounded-lg active:scale-95 transition-all cursor-pointer"
                        >
                          Invite to App
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Remove ${c.name} from your contacts?`)) {
                              removeContact(c.id);
                            }
                          }}
                          className="w-7 h-7 bg-gray-100 hover:bg-rose-100 text-gray-300 hover:text-rose-500 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                          title="Remove contact"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-100">
                  <p className="text-xs">All matching contacts are already registered members of SplitEasy!</p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          // DETAILED FRIEND DASHBOARD SUMMARY
          <motion.div
            key="friend-summary"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Header row */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveFriendId(null)}
                className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-xl flex items-center justify-center text-gray-600 active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full uppercase">
                  Back to Contacts
                </span>
                <h3 className="font-extrabold text-gray-900 text-lg">{activeFriend?.name}</h3>
              </div>
            </div>

            {/* Dynamic Friend Summary Banner Card */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img 
                  src={getUserPhoto(activeFriendId)} 
                  alt={activeFriend?.name} 
                  className="w-16 h-16 rounded-2xl object-cover"
                />
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">{activeFriend?.name}</h2>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-gray-500 mt-1">
                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {activeFriend?.phoneNumber}</span>
                    <span className="hidden sm:inline">•</span>
                    <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {activeFriend?.email}</span>
                  </div>
                </div>
              </div>

              {/* Status block overall balances */}
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center gap-4 min-w-[170px]">
                {(!friendBal || friendBal.net === 0) ? (
                  <div className="space-y-0.5 text-center w-full">
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Net Debt</span>
                    <h4 className="text-lg font-black text-gray-600">Perfectly Settled</h4>
                  </div>
                ) : friendBal.net > 0 ? (
                  <div className="space-y-0.5 text-left w-full pl-2">
                    <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider flex items-center gap-1 font-medium">
                      <TrendingUp className="w-3.5 h-3.5" />
                      They Owe You
                    </span>
                    <h4 className="text-xl font-black text-emerald-700">
                      {activeCurrencySymbol} {friendBal.net.toFixed(2)}
                    </h4>
                  </div>
                ) : (
                  <div className="space-y-0.5 text-left w-full pl-2">
                    <span className="text-[10px] uppercase font-bold text-rose-600 tracking-wider flex items-center gap-1 font-medium">
                      <TrendingDown className="w-3.5 h-3.5" />
                      You Owe Them
                    </span>
                    <h4 className="text-xl font-black text-rose-700">
                      {activeCurrencySymbol} {Math.abs(friendBal.net).toFixed(2)}
                    </h4>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Action triggers */}
            <div className="flex gap-3">
              <button
                onClick={() => setShowDirectExpenseModal(true)}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center"
              >
                Split Outside Group
              </button>

              {friendBal && friendBal.net !== 0 && (
                <button
                  onClick={() => {
                    setSettleAmount(Math.abs(friendBal.net).toString());
                    setShowSettleModal(true);
                  }}
                  className="flex-1 py-3 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold text-xs rounded-xl cursor-pointer transition-all active:scale-95 text-center"
                >
                  Settle Up Balance
                </button>
              )}

              {friendBal && friendBal.net > 0 && (
                <button
                  onClick={async () => {
                    await sendManualReminder(activeFriendId, 'direct_1on1');
                    alert(`Reminders transmitted securely via SMS and push notifications to ${activeFriend?.name}!`);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <Bell className="w-4 h-4" />
                  Remind
                </button>
              )}
            </div>

            {/* 1-on-1 Splits Ledger split files list */}
            <div className="space-y-4">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5 pt-2">
                <Receipt className="text-indigo-600 w-4.5 h-4.5" />
                Shared Ledger splits history
              </h3>

              {sharedExpenses.length > 0 ? (
                <div className="space-y-4">
                  {sharedExpenses.map(exp => {
                    const myShare = exp.splitDetails[currentUser.id] || 0;
                    const friendShare = exp.splitDetails[activeFriendId] || 0;

                    return (
                      <div key={exp.id} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-lg select-none">
                            💰
                          </div>
                          <div>
                            <span className="text-[10px] bg-slate-100 text-slate-700 py-0.5 px-2 rounded-full uppercase font-bold">
                              {exp.groupId ? 'Group Bill' : 'Direct Split'}
                            </span>
                            <h4 className="font-bold text-sm text-gray-900 mt-1">{exp.title}</h4>
                            <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Paid by {exp.paidById === currentUser.id ? 'You' : activeFriend?.name}</p>
                          </div>
                        </div>

                        {/* Split summaries details showing individual amounts */}
                        <div className="flex items-center gap-6 self-end sm:self-center">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-gray-400">Total Bill</span>
                            <div className="font-extrabold text-xs text-gray-900">
                              {activeCurrencySymbol} {exp.amount.toFixed(2)}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-gray-400">Your Share</span>
                            <div className="font-black text-xs text-indigo-600">
                              {activeCurrencySymbol} {myShare.toFixed(2)}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-gray-400">{activeFriend?.name} Share</span>
                            <div className="font-black text-xs text-rose-600">
                              {activeCurrencySymbol} {friendShare.toFixed(2)}
                            </div>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-10 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                  <Receipt className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <h4 className="font-normal text-xs text-gray-400">No common direct bills split history.</h4>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD CONTACT MODAL */}
      <AnimatePresence>
        {showAddContactModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Add Friend</h3>
                  <p className="text-[11px] text-indigo-100">Search by mobile number or add manually</p>
                </div>
                <button 
                  onClick={() => setShowAddContactModal(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddContactSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    autoFocus
                    placeholder="+971 50 123 4567"
                    value={newContactPhone}
                    onChange={(e) => { setNewContactPhone(e.target.value); setNewContactName(''); setPhoneMatchedUser(null); }}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Enter mobile number to search for registered SplitEasy users.</p>
                </div>

                {/* Matched registered user preview */}
                {phoneMatchedUser && (
                  <div className="p-3.5 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center gap-3">
                    <img
                      src={phoneMatchedUser.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80'}
                      alt={phoneMatchedUser.name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-gray-900">{phoneMatchedUser.name}</h4>
                      <p className="text-[11px] text-gray-400 font-mono">{phoneMatchedUser.phoneNumber}</p>
                      <span className="text-[10px] text-indigo-600 font-bold">Found in SplitEasy</span>
                    </div>
                  </div>
                )}

                {/* Manual name entry only when no user matched */}
                {!phoneMatchedUser && newContactPhone.replace(/\D/g, '').length >= 7 && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">
                        Contact Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Liam Neeson"
                        value={newContactName}
                        onChange={(e) => setNewContactName(e.target.value)}
                        className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        placeholder="liam@gmail.com"
                        value={newContactEmail}
                        onChange={(e) => setNewContactEmail(e.target.value)}
                        className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-[11px] text-amber-700 font-medium">
                      No SplitEasy user found with this number. They will be added as an unregistered contact.
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={!newContactPhone.trim()}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2"
                >
                  {phoneMatchedUser ? `Add ${phoneMatchedUser.name} as Friend` : 'Save to SplitEasy Contacts'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DIRECT EXPS SPLITS MODAL */}
      <AnimatePresence>
        {activeFriendId && showDirectExpenseModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Direct Split Outside Group</h3>
                  <p className="text-[11px] text-indigo-100">Split dinner, cabs or grocery splits instantly</p>
                </div>
                <button 
                  onClick={() => setShowDirectExpenseModal(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {deError && (
                <div className="mx-5 mt-4 p-3 bg-rose-50 text-rose-600 text-[11px] font-bold rounded-lg border border-rose-100">
                  {deError}
                </div>
              )}

              <form onSubmit={handleCreateDirectExpenseSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Expense Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dinner split at beach"
                    value={deTitle}
                    onChange={(e) => setDeTitle(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Amount ({activeCurrencySymbol})</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={deAmount}
                      onChange={(e) => setDeAmount(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Category</label>
                    <select
                      value={deCategory}
                      onChange={(e) => setDeCategory(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {['Dinner Split', 'Taxi Split', 'Shopping Split', 'Fuel Split', 'Other Split'].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-600">Who Paid?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDePaidBySelf(true)}
                        className={`px-3 py-1 font-bold rounded-lg border text-[10px] ${
                          dePaidBySelf ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-100'
                        }`}
                      >
                        You
                      </button>
                      <button
                        type="button"
                        onClick={() => setDePaidBySelf(false)}
                        className={`px-3 py-1 font-bold rounded-lg border text-[10px] ${
                          !dePaidBySelf ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-100'
                        }`}
                      >
                        {activeFriend?.name}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-gray-400 uppercase">
                      <span>Your Split %</span>
                      <span>{deSplitShare}% (You)</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={deSplitShare}
                      onChange={(e) => setDeSplitShare(e.target.value)}
                      className="w-full accent-indigo-600"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1 font-semibold">
                      <span>You pay {activeCurrencySymbol} {((parseFloat(deAmount) || 0) * (parseFloat(deSplitShare) || 0) / 100).toFixed(2)}</span>
                      <span>{activeFriend?.name} pays {activeCurrencySymbol} {((parseFloat(deAmount) || 0) * (100 - (parseFloat(deSplitShare) || 0)) / 100).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2"
                >
                  Create Direct Expense Split
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANUAL SETTLEMENT CONFIRMATION MODAL */}
      <AnimatePresence>
        {activeFriendId && showSettleModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="p-5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Mark as Settled</h3>
                  <p className="text-[11px] text-indigo-100">Establish and log manual payments between ourselves</p>
                </div>
                <button 
                  onClick={() => setShowSettleModal(false)}
                  className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {settleError && (
                <div className="mx-5 mt-4 p-3 bg-rose-50 text-rose-600 text-[11px] font-bold rounded-lg border border-rose-100">
                  {settleError}
                </div>
              )}

              <form onSubmit={handleSettleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Settlement Amount ({activeCurrencySymbol})</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Payment Channel Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Transferred via internal cash / Google Pay app"
                    value={settleNotes}
                    onChange={(e) => setSettleNotes(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="p-3.5 bg-amber-50 rounded-2xl flex items-start gap-2.5 text-amber-800 text-[11px]">
                  <AlertCircle className="w-4 h-4 text-amber-555 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">No gateway integration:</strong> Marking settlements simply updates outstanding debt sheets. Make sure physical funds are received before marking as paid!
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-650 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all active:scale-95 text-center mt-2 flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  Manually Confirm Settlement Paid
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

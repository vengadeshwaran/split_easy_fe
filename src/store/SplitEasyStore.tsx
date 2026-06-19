import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile, Group, Expense, Settlement, PaymentRequest,
  ActivityLog, CurrencyConfig, DeviceContact, SplitPermissions
} from '../types';
import { requestPushPermission } from '../lib/notifications';
import { phonesMatch } from '../utils/phone';
import { apiLogin, apiRegister, apiLogout, setStoredToken, clearStoredToken, getStoredToken } from '../lib/authApi';
import {
  fetchGroups, apiCreateGroup, apiUpdateGroup, apiDeleteGroup, apiLeaveGroup,
  fetchExpenses, apiCreateExpense, apiUpdateExpense, apiDeleteExpense,
  fetchSettlements, apiCreateSettlement, apiUpdateSettlement,
} from '../lib/groupsApi';
import { fetchContacts, apiAddContact, apiRemoveContact, fetchAllUsers } from '../lib/contactsApi';
import { fetchRequests, apiCreateRequest, apiUpdateRequest } from '../lib/requestsApi';
import { apiUpdateProfile } from '../lib/settingsApi';

interface SplitEasyContextType {
  refreshData: () => Promise<void>;
  currentUser: UserProfile | null;
  setCurrentUser: (user: UserProfile | null) => void;
  users: UserProfile[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  paymentRequests: PaymentRequest[];
  activityLogs: ActivityLog[];
  currencies: CurrencyConfig[];
  contacts: DeviceContact[];
  splitPermissions: SplitPermissions;
  loading: boolean;

  // Auth operations
  loginWithPhone: (phone: string) => Promise<boolean>;
  loginWithEmail: (email: string, pass: string, phone?: string, name?: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  needsPhoneAfterGoogle: boolean;
  completeGoogleRegistration: (phone: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<void>;

  // Group operations
  createGroup: (name: string, description: string, type: Group['type'], memberIds: string[], image?: string) => Promise<string>;
  updateGroup: (groupId: string, data: Partial<Group>) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;

  // Expense operations
  createExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateExpense: (expenseId: string, data: Partial<Expense>) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;

  // Settlement operations
  markAsPaid: (expenseId: string, payerId: string, payeeId: string, amount: number, notes: string) => Promise<void>;
  updateSettlementStatus: (settlementId: string, status: Settlement['status'], notes?: string) => Promise<void>;

  // Payment Request operations
  requestMoney: (targetUserId: string, amount: number, message: string) => Promise<string>;
  updateRequestStatus: (requestId: string, status: PaymentRequest['status']) => Promise<void>;
  sendReminder: (requestId: string) => Promise<void>;
  sendManualReminder: (participantId: string, expenseId: string) => Promise<void>;

  // Contacts
  addContact: (name: string, phone: string, email: string) => void;
  removeContact: (id: string) => void;

  // Admin specific mutations
  adminUpdateSplitPermissions: (perms: Partial<SplitPermissions>) => void;
  adminSetUserStatus: (userId: string, status: UserProfile['status']) => Promise<void>;
  adminToggleAdmin: (userId: string) => Promise<void>;
  adminDeleteGroup: (groupId: string) => Promise<void>;
  adminUpdateCurrency: (code: string, data: Partial<CurrencyConfig>) => Promise<void>;
  adminAddCurrency: (currency: CurrencyConfig) => Promise<void>;
  adminBroadcastNotification: (message: string) => Promise<void>;

  // Utilities
  getCurrencySymbol: (code?: string) => string;
  resolveUserName: (id: string) => string;
}

const SplitEasyContext = createContext<SplitEasyContextType | undefined>(undefined);

// Hardcoded seed data for high-fidelity fallback and admin controls
const defaultSplitPermissions: SplitPermissions = {
  allCanViewAmounts: true,
  allCanSettleUp: false,
  organizerOnlyMarkPaid: true,
};

const initialCurrencies: CurrencyConfig[] = [
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', enabled: true, isDefault: true },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', enabled: true, isDefault: false },
  { code: 'USD', symbol: '$', name: 'US Dollar', enabled: true, isDefault: false },
  { code: 'EUR', symbol: '€', name: 'Euro', enabled: true, isDefault: false },
  { code: 'GBP', symbol: '£', name: 'British Pound', enabled: true, isDefault: false }
];

const initialUsers: UserProfile[] = [];

const initialGroups: Group[] = [];

const initialExpenses: Expense[] = [];

const initialSettlements: Settlement[] = [];

const initialRequests: PaymentRequest[] = [];

const initialActivities: ActivityLog[] = [];

const initialContacts: DeviceContact[] = [];

export const SplitEasyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyConfig[]>([]);
  const [contacts, setContacts] = useState<DeviceContact[]>([]);
  const [splitPermissions, setSplitPermissions] = useState<SplitPermissions>(defaultSplitPermissions);
  const [loading, setLoading] = useState(true);
  const [needsPhoneAfterGoogle, setNeedsPhoneAfterGoogle] = useState(false);
  const pendingGoogleUserRef = React.useRef<any>(null);

  // Load Initial State
  useEffect(() => {
    try {
      const jwtToken = localStorage.getItem('spliteasy_jwt');
      const storedUser = localStorage.getItem('spliteasy_current_user');
      const storedUsers = localStorage.getItem('spliteasy_users');
      const storedGroups = localStorage.getItem('spliteasy_groups');
      const storedExpenses = localStorage.getItem('spliteasy_expenses');
      const storedSettlements = localStorage.getItem('spliteasy_settlements');
      const storedRequests = localStorage.getItem('spliteasy_requests');
      const storedActivities = localStorage.getItem('spliteasy_activities');
      const storedCurrencies = localStorage.getItem('spliteasy_currencies');
      const storedContacts = localStorage.getItem('spliteasy_contacts');
      const storedSplitPerms = localStorage.getItem('spliteasy_split_permissions');

      // Only auto-login if a JWT token exists — otherwise show auth screen
      if (jwtToken && storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      } else {
        setCurrentUser(null);
      }

      const actUsers = storedUsers ? JSON.parse(storedUsers) : initialUsers;
      const actGroups = storedGroups ? JSON.parse(storedGroups) : initialGroups;
      const actExpenses = storedExpenses ? JSON.parse(storedExpenses) : initialExpenses;
      const actSettlements = storedSettlements ? JSON.parse(storedSettlements) : initialSettlements;
      const actRequests = storedRequests ? JSON.parse(storedRequests) : initialRequests;
      const actActivities = storedActivities ? JSON.parse(storedActivities) : initialActivities;
      const actCurrencies = storedCurrencies ? JSON.parse(storedCurrencies) : initialCurrencies;
      const actContacts = storedContacts ? JSON.parse(storedContacts) : initialContacts;
      const actSplitPerms = storedSplitPerms ? JSON.parse(storedSplitPerms) : defaultSplitPermissions;

      setUsers(actUsers);
      setGroups(actGroups);
      setExpenses(actExpenses);
      setSettlements(actSettlements);
      setPaymentRequests(actRequests);
      setActivityLogs(actActivities);
      setCurrencies(actCurrencies);
      setContacts(actContacts);
      setSplitPermissions(actSplitPerms);

      if (!storedUsers) {
        localStorage.setItem('spliteasy_users', JSON.stringify(actUsers));
        localStorage.setItem('spliteasy_groups', JSON.stringify(actGroups));
        localStorage.setItem('spliteasy_expenses', JSON.stringify(actExpenses));
        localStorage.setItem('spliteasy_settlements', JSON.stringify(actSettlements));
        localStorage.setItem('spliteasy_requests', JSON.stringify(actRequests));
        localStorage.setItem('spliteasy_activities', JSON.stringify(actActivities));
        localStorage.setItem('spliteasy_currencies', JSON.stringify(actCurrencies));
        localStorage.setItem('spliteasy_contacts', JSON.stringify(actContacts));
      }
    } catch (err) {
      console.error("Error setting up data store: ", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all data from API and update store state
  const refreshData = async () => {
    if (!currentUser || !getStoredToken()) return;
    try {
      const [apiGroups, apiExpenses, apiSettlements, apiContacts, apiRequests, apiAllUsers] = await Promise.all([
        fetchGroups(), fetchExpenses(), fetchSettlements(),
        fetchContacts(), fetchRequests(), fetchAllUsers()
      ]);

      setGroups(apiGroups);
      setExpenses(apiExpenses);
      setSettlements(apiSettlements);
      syncLocal('spliteasy_groups', apiGroups);
      syncLocal('spliteasy_expenses', apiExpenses);
      syncLocal('spliteasy_settlements', apiSettlements);

      setContacts(apiContacts);
      syncLocal('spliteasy_contacts', apiContacts);

      setPaymentRequests(apiRequests);
      syncLocal('spliteasy_requests', apiRequests);

      // Normalize API user IDs to strings — backend returns id as number (e.g. 1),
      // but group memberIds are stored as strings ("1" or "user_TIMESTAMP").
      // Strict === comparison would fail without this normalization.
      const apiUsersNormalized = apiAllUsers.map(u => ({ ...u, id: String(u.id) }));
      const apiIdStrSet = new Set(apiUsersNormalized.map(u => u.id));

      // Read the CURRENT localStorage users BEFORE overwriting.
      // Users who logged in via Phone OTP are local-only (never in the backend).
      // Without this merge, every refreshData call would erase them and they'd
      // forever show as "Unknown Member" in groups/expenses they belong to.
      const prevStoredUsers: UserProfile[] = JSON.parse(
        localStorage.getItem('spliteasy_users') || '[]'
      );
      const localOnlyUsers = prevStoredUsers.filter(
        u => String(u.id) !== String(currentUser.id) && !apiIdStrSet.has(String(u.id))
      );

      const merged: UserProfile[] = [
        currentUser,
        ...apiUsersNormalized.filter(u => u.id !== String(currentUser.id)),
        ...localOnlyUsers,
      ];
      setUsers(merged);
      syncLocal('spliteasy_users', merged);
    } catch {
      // API unavailable — keep existing state
    }
  };

  // Load all data from API when user logs in
  useEffect(() => {
    refreshData();
  }, [currentUser?.id]);

  // Sync to localStorage Helper
  const syncLocal = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  // Auth Operations
  const loginWithPhone = async (phone: string): Promise<boolean> => {
    const existingUser = users.find(u => phonesMatch(u.phoneNumber, phone));
    if (existingUser) {
      if (existingUser.status === 'suspended') {
        throw new Error("Your account has been suspended by the administrator.");
      }
      setCurrentUser(existingUser);
      syncLocal('spliteasy_current_user', existingUser);
      requestPushPermission();
      return true;
    }

    const formattedName = phone.slice(-4);
    const newUser: UserProfile = {
      id: 'user_' + Date.now(),
      name: `User ${formattedName}`,
      email: '',
      phoneNumber: phone,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
      preferredCurrency: 'AED',
      isAdmin: false,
      status: 'active',
      notification_email: true,
      notification_push: true,
      createdAt: new Date().toISOString()
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    syncLocal('spliteasy_users', updatedUsers);
    setCurrentUser(newUser);
    syncLocal('spliteasy_current_user', newUser);
    requestPushPermission();
    return true;
  };

  const loginWithEmail = async (email: string, pass: string, phone?: string, name?: string): Promise<boolean> => {
    const isRegistering = !!phone;

    try {
      let response;
      if (isRegistering) {
        if (!phone.trim()) throw new Error('Mobile number is required for registration.');
        if (phone.replace(/\D/g, '').length < 7) throw new Error('Please enter a valid mobile number.');
        const displayName = name?.trim() || (email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1));
        response = await apiRegister({ name: displayName, email, password: pass, phone_number: phone.trim() });
      } else {
        response = await apiLogin({ email, password: pass });
      }

      const apiUser = response.user;
      // Preserve the existing local user_* ID if this email is already in the store
      // so that all expenses / groups / settlements remain correctly linked
      const localMatch = users.find(u => u.email.toLowerCase() === apiUser.email.toLowerCase());
      const mappedUser: UserProfile = {
        id: localMatch?.id || String(apiUser.id),
        name: apiUser.name,
        email: apiUser.email,
        phoneNumber: apiUser.phone_number,
        profilePhotoUrl: apiUser.profile_photo_url || localMatch?.profilePhotoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
        preferredCurrency: apiUser.preferred_currency,
        isAdmin: apiUser.is_admin,
        status: apiUser.status as UserProfile['status'],
        notification_email: localMatch?.notification_email ?? true,
        notification_push: localMatch?.notification_push ?? true,
        createdAt: localMatch?.createdAt || apiUser.created_at,
      };

      setStoredToken(response.token);

      const updatedUsers = localMatch
        ? users.map(u => u.email.toLowerCase() === apiUser.email.toLowerCase() ? mappedUser : u)
        : [...users, mappedUser];
      setUsers(updatedUsers);
      syncLocal('spliteasy_users', updatedUsers);

      setCurrentUser(mappedUser);
      syncLocal('spliteasy_current_user', mappedUser);
      requestPushPermission();
      return true;

    } catch (err: any) {
      throw new Error(err.message || 'Authentication failed.');
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    const existingUser = users.find(u => u.email.toLowerCase() === 'vengadeshwaran2061992@gmail.com');
    if (existingUser) {
      if (existingUser.status === 'suspended') throw new Error("Your account has been suspended by the administrator.");
      setCurrentUser(existingUser);
      syncLocal('spliteasy_current_user', existingUser);
      requestPushPermission();
      return true;
    }
    pendingGoogleUserRef.current = { uid: 'mock_' + Date.now(), email: 'vengadeshwaran2061992@gmail.com', displayName: 'Vengadesh', photoURL: '', phoneNumber: null };
    setNeedsPhoneAfterGoogle(true);
    return false;
  };

  const completeGoogleRegistration = async (phone: string): Promise<boolean> => {
    const googleUser = pendingGoogleUserRef.current;
    if (!googleUser) throw new Error('No pending Google registration found.');
    if (!phone?.trim()) throw new Error('Mobile number is required.');
    if (phone.replace(/\D/g, '').length < 7) throw new Error('Please enter a valid mobile number.');
    if (users.some(u => phonesMatch(u.phoneNumber, phone))) throw new Error('This mobile number is already registered.');

    const emailLower = googleUser.email?.toLowerCase() || '';
    const newUser: UserProfile = {
      id: 'user_' + googleUser.uid,
      name: googleUser.displayName || emailLower.split('@')[0] || 'User',
      email: googleUser.email || emailLower,
      phoneNumber: phone.trim(),
      profilePhotoUrl: googleUser.photoURL || '',
      preferredCurrency: 'AED',
      isAdmin: false,
      status: 'active',
      notification_email: true,
      notification_push: true,
      createdAt: new Date().toISOString()
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    syncLocal('spliteasy_users', updatedUsers);
    setCurrentUser(newUser);
    syncLocal('spliteasy_current_user', newUser);
    requestPushPermission();

    pendingGoogleUserRef.current = null;
    setNeedsPhoneAfterGoogle(false);
    return true;
  };

  const logout = async () => {
    await apiLogout();
    clearStoredToken();
    setCurrentUser(null);
    localStorage.removeItem('spliteasy_current_user');
  };

  const updateProfile = async (profile: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...profile };
    setCurrentUser(updated);
    syncLocal('spliteasy_current_user', updated);

    const updatedUsers = users.map(u => u.id === currentUser.id ? updated : u);
    setUsers(updatedUsers);
    syncLocal('spliteasy_users', updatedUsers);

    // Persist to backend — fire-and-forget, optimistic update already applied
    if (getStoredToken()) {
      apiUpdateProfile({
        name: profile.name,
        email: profile.email,
        phoneNumber: profile.phoneNumber,
        profilePhotoUrl: profile.profilePhotoUrl,
        preferredCurrency: profile.preferredCurrency,
        isAdmin: profile.isAdmin,
        notification_push: profile.notification_push,
        notification_email: profile.notification_email,
      }).catch(console.warn);
    }

    addLog('system_alert', `Profile details updated for ${currentUser.name}`);
  };

  // Log Helper
  const addLog = async (type: ActivityLog['type'], description: string, groupId: string | null = null) => {
    const actor = currentUser?.id || 'system';
    const newLog: ActivityLog = {
      id: 'act_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      type,
      userId: actor,
      groupId,
      description,
      createdAt: new Date().toISOString()
    };

    setActivityLogs(prev => [newLog, ...prev]);
    const stored = JSON.parse(localStorage.getItem('spliteasy_activities') || '[]');
    localStorage.setItem('spliteasy_activities', JSON.stringify([newLog, ...stored]));
  };

  // Group Operations
  const createGroup = async (
    name: string,
    description: string,
    type: Group['type'],
    memberIds: string[],
    image?: string
  ): Promise<string> => {
    if (!currentUser) throw new Error("Authenticated session required.");
    const realMembers = Array.from(new Set([currentUser.id, ...memberIds]));
    const groupId = 'group_' + Date.now();

    const newGroup: Group = {
      id: groupId,
      name,
      description,
      profileImageUrl: image || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150&auto=format&fit=crop&q=60',
      type,
      adminIds: [currentUser.id],
      memberIds: realMembers,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    apiCreateGroup(newGroup).catch(console.warn);

    const updatedGroups = [newGroup, ...groups];
    setGroups(updatedGroups);
    syncLocal('spliteasy_groups', updatedGroups);

    await addLog('group_created', `${currentUser.name} created group "${name}"`, groupId);
    return groupId;
  };

  const updateGroup = async (groupId: string, data: Partial<Group>) => {
    const updatedGroups = groups.map(g =>
      g.id === groupId ? { ...g, ...data, updatedAt: new Date().toISOString() } : g
    );
    setGroups(updatedGroups);
    syncLocal('spliteasy_groups', updatedGroups);

    apiUpdateGroup(groupId, data).catch(console.warn);
    await addLog('group_updated', `Group profile details updated`, groupId);
  };

  const deleteGroup = async (groupId: string) => {
    const grp = groups.find(g => g.id === groupId);

    apiDeleteGroup(groupId).catch(console.warn);

    const updatedGroups = groups.filter(g => g.id !== groupId);
    setGroups(updatedGroups);
    syncLocal('spliteasy_groups', updatedGroups);

    const updatedExpenses = expenses.filter(e => e.groupId !== groupId);
    setExpenses(updatedExpenses);
    syncLocal('spliteasy_expenses', updatedExpenses);

    await addLog('group_updated', `${currentUser?.name || 'Admin'} deleted group "${grp?.name || 'Untitled'}"`);
  };

  const leaveGroup = async (groupId: string) => {
    if (!currentUser) return;
    const grp = groups.find(g => g.id === groupId);
    if (!grp) return;

    const newMembers = grp.memberIds.filter(m => m !== currentUser.id);
    const newAdmins = grp.adminIds.filter(a => a !== currentUser.id);

    if (newMembers.length === 0) {
      await deleteGroup(groupId);
      return;
    }

    apiLeaveGroup(groupId, currentUser.id).catch(console.warn);

    const finalAdmins = newAdmins.length === 0 ? [newMembers[0]] : newAdmins;
    await updateGroup(groupId, { memberIds: newMembers, adminIds: finalAdmins });
    await addLog('group_updated', `${currentUser.name} left the group`, groupId);
  };

  // Expense Operations
  const createExpense = async (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
    if (!currentUser) throw new Error("Authenticated session required.");
    const expId = 'exp_' + Date.now();
    const newExpense: Expense = {
      ...expenseData,
      id: expId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    apiCreateExpense(newExpense).catch(console.warn);

    const updatedExpenses = [newExpense, ...expenses];
    setExpenses(updatedExpenses);
    syncLocal('spliteasy_expenses', updatedExpenses);

    const groupName = expenseData.groupId ? ` inside "${groups.find(g => g.id === expenseData.groupId)?.name}"` : ' directly';
    await addLog('expense_created', `${currentUser.name} added "${expenseData.title}" of AED ${expenseData.amount.toFixed(2)}${groupName}`, expenseData.groupId);
    return expId;
  };

  const updateExpense = async (expenseId: string, data: Partial<Expense>) => {
    const updatedExpenses = expenses.map(e =>
      e.id === expenseId ? { ...e, ...data, updatedAt: new Date().toISOString() } : e
    );
    setExpenses(updatedExpenses);
    syncLocal('spliteasy_expenses', updatedExpenses);

    apiUpdateExpense(expenseId, data).catch(console.warn);

    const exp = expenses.find(e => e.id === expenseId);
    await addLog('expense_updated', `Expense "${exp?.title || 'Untitled'}" updated`, exp?.groupId || null);
  };

  const deleteExpense = async (expenseId: string) => {
    const exp = expenses.find(e => e.id === expenseId);
    if (!exp) return;

    apiDeleteExpense(expenseId).catch(console.warn);

    const updatedExpenses = expenses.filter(e => e.id !== expenseId);
    setExpenses(updatedExpenses);
    syncLocal('spliteasy_expenses', updatedExpenses);

    const updatedSettlements = settlements.filter(s => s.expenseId !== expenseId);
    setSettlements(updatedSettlements);
    syncLocal('spliteasy_settlements', updatedSettlements);

    await addLog('expense_deleted', `${currentUser?.name} deleted expense "${exp.title}"`, exp.groupId);
  };

  // Settlement Operations
  const markAsPaid = async (expenseId: string, payerId: string, payeeId: string, amount: number, notes: string) => {
    if (!currentUser) return;
    const settleId = 'settle_' + Date.now();
    const newSettlement: Settlement = {
      id: settleId,
      expenseId,
      payerId,
      payeeId,
      amount,
      notes,
      status: 'paid',
      verifiedByPayee: currentUser.id === payeeId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    apiCreateSettlement(newSettlement).catch(console.warn);

    const updatedSettlements = [newSettlement, ...settlements];
    setSettlements(updatedSettlements);
    syncLocal('spliteasy_settlements', updatedSettlements);

    const relevantExp = expenses.find(e => e.id === expenseId);
    if (relevantExp) {
      const allExpSettles = updatedSettlements.filter(s => s.expenseId === expenseId && s.status === 'paid');
      const totalPaidAmount = allExpSettles.reduce((prev, curr) => prev + curr.amount, 0);
      const totalOwedAmount = relevantExp.amount - (relevantExp.splitDetails[relevantExp.paidById] || 0);

      let newStatus: Expense['settlementStatus'] = 'pending';
      if (totalPaidAmount >= totalOwedAmount - 0.05) {
        newStatus = 'paid';
      } else if (totalPaidAmount > 0) {
        newStatus = 'partially_paid';
      }

      await updateExpense(expenseId, { settlementStatus: newStatus });
    }

    const payerName = users.find(u => u.id === payerId)?.name || 'Unknown Member';
    const payeeName = users.find(u => u.id === payeeId)?.name || 'someone';
    await addLog('payment_completed', `${payerName} marked as paid ${amount.toFixed(2)} to ${payeeName}`, relevantExp?.groupId || null);
  };

  const updateSettlementStatus = async (settlementId: string, status: Settlement['status'], notes?: string) => {
    const updatedSettlements = settlements.map(s =>
      s.id === settlementId
        ? { ...s, status, verifiedByPayee: status === 'paid' ? true : s.verifiedByPayee, notes: notes || s.notes, updatedAt: new Date().toISOString() }
        : s
    );
    setSettlements(updatedSettlements);
    syncLocal('spliteasy_settlements', updatedSettlements);

    apiUpdateSettlement(settlementId, { status, notes }).catch(console.warn);

    const settle = settlements.find(s => s.id === settlementId);
    if (settle) {
      const exp = expenses.find(e => e.id === settle.expenseId);
      if (exp) {
        const allExpSettles = updatedSettlements.filter(s => s.expenseId === exp.id && s.status === 'paid');
        const totalPaidAmount = allExpSettles.reduce((prev, curr) => prev + curr.amount, 0);
        const totalOwedAmount = exp.amount - (exp.splitDetails[exp.paidById] || 0);

        let newStatus: Expense['settlementStatus'] = 'pending';
        if (totalPaidAmount >= totalOwedAmount - 0.05) {
          newStatus = 'paid';
        } else if (totalPaidAmount > 0) {
          newStatus = 'partially_paid';
        }
        await updateExpense(exp.id, { settlementStatus: newStatus });
      }
    }

    await addLog('payment_completed', `Payment settlement status marked as ${status}`);
  };

  // Payment Requests
  const requestMoney = async (targetUserId: string, amount: number, message: string): Promise<string> => {
    if (!currentUser) throw new Error("Authenticated is required.");
    const reqId = 'req_' + Date.now();
    const newRequest: PaymentRequest = {
      id: reqId,
      requesterId: currentUser.id,
      targetUserId,
      amount,
      message,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updated = [newRequest, ...paymentRequests];
    setPaymentRequests(updated);
    syncLocal('spliteasy_requests', updated);

    apiCreateRequest(newRequest).catch(console.warn);

    const targetName = users.find(u => u.id === targetUserId)?.name || 'Unknown Member';
    await addLog('payment_requested', `${currentUser.name} requested AED ${amount.toFixed(2)} from ${targetName}`);
    return reqId;
  };

  const updateRequestStatus = async (requestId: string, status: PaymentRequest['status']) => {
    const updated = paymentRequests.map(r =>
      r.id === requestId ? { ...r, status, updatedAt: new Date().toISOString() } : r
    );
    setPaymentRequests(updated);
    syncLocal('spliteasy_requests', updated);

    apiUpdateRequest(requestId, { status }).catch(console.warn);

    const req = paymentRequests.find(r => r.id === requestId);
    if (req) {
      const targetUser = users.find(u => u.id === req.targetUserId)?.name || 'someone';
      await addLog('payment_completed', `Request of AED ${req.amount.toFixed(2)} was marked as ${status} by ${targetUser}`);
    }
  };

  const sendReminder = async (requestId: string) => {
    const req = paymentRequests.find(r => r.id === requestId);
    if (!req) return;
    const targetName = users.find(u => u.id === req.targetUserId)?.name || 'contact';
    await addLog('reminder_sent', `Reminder notification transmitted manually to ${targetName} for request of AED ${req.amount.toFixed(2)}`);
  };

  const sendManualReminder = async (participantId: string, expenseId: string) => {
    const exp = expenses.find(e => e.id === expenseId);
    if (!exp) return;
    const pName = users.find(u => u.id === participantId)?.name || 'Participant';
    const amount = exp.splitDetails[participantId] || 0;
    await addLog('reminder_sent', `Instant payment reminder sent to ${pName} for "${exp.title}" (AED ${amount.toFixed(2)})`, exp.groupId);
  };

  // Contacts
  const addContact = (name: string, phone: string, email: string) => {
    const alreadyExists = contacts.some(c => phonesMatch(c.phoneNumber, phone));
    if (alreadyExists) return;

    // Optimistic local add
    const tempId = 'contact_temp_' + Date.now();
    const isReg = users.some(u => phonesMatch(u.phoneNumber, phone) || (email && u.email.toLowerCase() === email.toLowerCase()));
    const matchedUser = isReg ? users.find(u => phonesMatch(u.phoneNumber, phone) || (email && u.email.toLowerCase() === email.toLowerCase())) : null;
    const optimistic: DeviceContact = {
      id: tempId,
      name: matchedUser?.name || name,
      phoneNumber: matchedUser?.phoneNumber || phone,
      email: matchedUser?.email || email,
      isRegistered: isReg,
    };
    const withOptimistic = [optimistic, ...contacts];
    setContacts(withOptimistic);
    syncLocal('spliteasy_contacts', withOptimistic);

    // Persist to API and replace temp with real id
    apiAddContact({ name, phoneNumber: phone, email }).then(saved => {
      setContacts(prev => {
        const updated = prev.map(c => c.id === tempId ? saved : c);
        syncLocal('spliteasy_contacts', updated);
        return updated;
      });
    }).catch(console.warn);
  };

  const removeContact = (id: string) => {
    const updated = contacts.filter(c => c.id !== id);
    setContacts(updated);
    syncLocal('spliteasy_contacts', updated);
    apiRemoveContact(id).catch(console.warn);
  };

  // Admin Controls
  const adminUpdateSplitPermissions = (perms: Partial<SplitPermissions>) => {
    const updated = { ...splitPermissions, ...perms };
    setSplitPermissions(updated);
    localStorage.setItem('spliteasy_split_permissions', JSON.stringify(updated));
  };

  const adminSetUserStatus = async (userId: string, status: UserProfile['status']) => {
    const updatedUsers = users.map(u => u.id === userId ? { ...u, status } : u);
    setUsers(updatedUsers);
    syncLocal('spliteasy_users', updatedUsers);

    if (userId === currentUser?.id && status === 'suspended') {
      logout();
    }

    await addLog('system_alert', `Administrator updated User status of ${users.find(u => u.id === userId)?.name} to "${status}"`);
  };

  const adminToggleAdmin = async (userId: string) => {
    if (userId === currentUser?.id) return;
    const target = users.find(u => u.id === userId);
    if (!target) return;
    const updatedUsers = users.map(u => u.id === userId ? { ...u, isAdmin: !u.isAdmin } : u);
    setUsers(updatedUsers);
    syncLocal('spliteasy_users', updatedUsers);
    await addLog('system_alert', `Administrator ${!target.isAdmin ? 'granted' : 'revoked'} admin privileges for ${target.name}`);
  };

  const adminDeleteGroup = async (groupId: string) => {
    await deleteGroup(groupId);
  };

  const adminUpdateCurrency = async (code: string, data: Partial<CurrencyConfig>) => {
    const updatedCurrencies = currencies.map(c => {
      if (c.code === code) return { ...c, ...data };
      if (data.isDefault && c.code !== code) return { ...c, isDefault: false };
      return c;
    });

    setCurrencies(updatedCurrencies);
    syncLocal('spliteasy_currencies', updatedCurrencies);

    await addLog('system_alert', `Administrator updated Currency configuration for ${code}`);
  };

  const adminAddCurrency = async (currency: CurrencyConfig) => {
    let updated = [...currencies, currency];
    if (currency.isDefault) {
      updated = updated.map(c => c.code === currency.code ? c : { ...c, isDefault: false });
    }
    setCurrencies(updated);
    syncLocal('spliteasy_currencies', updated);

    await addLog('system_alert', `Administrator added new active Currency option ${currency.code}`);
  };

  const adminBroadcastNotification = async (message: string) => {
    await addLog('system_alert', `Broadcast Notification: "${message}"`);
  };

  const getCurrencySymbol = (code?: string): string => {
    const targetCode = code || currentUser?.preferredCurrency || 'AED';
    const c = currencies.find(curr => curr.code === targetCode);
    return c ? c.symbol : targetCode;
  };

  const resolveUserName = (id: string): string => {
    // Use String() on both sides — API may return numeric IDs (1) while stored IDs are strings ("1")
    const fromUsers = users.find(u => String(u.id) === String(id));
    if (fromUsers) return fromUsers.name;
    const fromContacts = contacts.find(c => c.id === id);
    if (fromContacts) return fromContacts.name;
    return 'Unknown Member';
  };

  return (
    <SplitEasyContext.Provider value={{
      refreshData,
      currentUser,
      setCurrentUser,
      users,
      groups,
      expenses,
      settlements,
      paymentRequests,
      activityLogs,
      currencies,
      contacts,
      splitPermissions,
      loading,
      loginWithPhone,
      loginWithEmail,
      loginWithGoogle,
      needsPhoneAfterGoogle,
      completeGoogleRegistration,
      logout,
      updateProfile,
      createGroup,
      updateGroup,
      deleteGroup,
      leaveGroup,
      createExpense,
      updateExpense,
      deleteExpense,
      markAsPaid,
      updateSettlementStatus,
      requestMoney,
      updateRequestStatus,
      sendReminder,
      sendManualReminder,
      addContact,
      removeContact,
      getCurrencySymbol,
      resolveUserName,
      adminUpdateSplitPermissions,
      adminSetUserStatus,
      adminDeleteGroup,
      adminUpdateCurrency,
      adminAddCurrency,
      adminBroadcastNotification,
    }}>
      {children}
    </SplitEasyContext.Provider>
  );
};

export const useSplitEasy = () => {
  const context = useContext(SplitEasyContext);
  if (context === undefined) {
    throw new Error('useSplitEasy must be used within a SplitEasyProvider');
  }
  return context;
};

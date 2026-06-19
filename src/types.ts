export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  profilePhotoUrl: string;
  preferredCurrency: string; // e.g., 'AED', 'INR', 'USD', 'EUR', 'GBP'
  isAdmin: boolean;
  status: 'active' | 'suspended';
  notification_email: boolean;
  notification_push: boolean;
  createdAt: string;
}

export type GroupType = 'friends' | 'family' | 'office' | 'trip' | 'roommates';

export interface Group {
  id: string;
  name: string;
  description: string;
  profileImageUrl: string;
  type: GroupType;
  adminIds: string[];
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type SplitType = 'equal' | 'percentage' | 'shares' | 'custom' | 'unequal';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  notes: string;
  date: string; // YYYY-MM-DD
  receiptUrl?: string;
  paidById: string; // Who paid for the expense
  groupId: string | null; // null if split outside group (direct split)
  splitType: SplitType;
  participantIds: string[];
  // If equal: splitDetails could be empty or calculated
  // If percentage: { userId: percentage_number }
  // If shares: { userId: shares_count }
  // If custom/unequal: { userId: exact_amount }
  splitDetails: Record<string, number>;
  settlementStatus: 'pending' | 'partially_paid' | 'paid' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface Settlement {
  id: string;
  expenseId: string | null; // Can be null if manual direct settlement
  payerId: string; // Who is paying/paid
  payeeId: string; // Who received the money
  amount: number;
  notes: string;
  status: 'pending' | 'partially_paid' | 'paid' | 'cancelled';
  verifiedByPayee: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRequest {
  id: string;
  requesterId: string;
  targetUserId: string;
  amount: number;
  message: string;
  status: 'pending' | 'paid' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  type: 'expense_created' | 'expense_updated' | 'expense_deleted' | 'payment_requested' | 'reminder_sent' | 'payment_completed' | 'group_updated' | 'group_created' | 'system_alert';
  userId: string; // Actor
  groupId: string | null;
  description: string;
  createdAt: string;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  enabled: boolean;
  isDefault: boolean;
}

export interface DeviceContact {
  id: string;
  name: string;
  phoneNumber: string;
  email: string;
  isRegistered: boolean;
}

export interface SplitPermissions {
  allCanViewAmounts: boolean;   // true = all participants see split amounts; false = organizer only
  allCanSettleUp: boolean;      // true = any participant can settle; false = debtor only
  organizerOnlyMarkPaid: boolean; // true = only payer/organizer can mark as paid
}

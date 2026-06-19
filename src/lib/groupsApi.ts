import type { Group, Expense, Settlement } from '../types';
import api from './api';

// ── Groups ────────────────────────────────────────────────────────────────────
export const fetchGroups = (): Promise<Group[]> =>
  api.get<Group[]>('/groups').then(r => r.data);

export const apiCreateGroup = (data: Group): Promise<Group> =>
  api.post<Group>('/groups', data).then(r => r.data);

export const apiUpdateGroup = (id: string, data: Partial<Group>): Promise<Group> =>
  api.put<Group>(`/groups/${id}`, data).then(r => r.data);

export const apiDeleteGroup = (id: string): Promise<void> =>
  api.delete(`/groups/${id}`).then(() => undefined);

export const apiLeaveGroup = (groupId: string, userId: string): Promise<void> =>
  api.post(`/groups/${groupId}/leave`, { userId }).then(() => undefined);

// ── Expenses ──────────────────────────────────────────────────────────────────
export const fetchExpenses = (groupId?: string): Promise<Expense[]> =>
  api.get<Expense[]>('/expenses', { params: groupId ? { groupId } : {} }).then(r => r.data);

export const apiCreateExpense = (data: Expense): Promise<Expense> =>
  api.post<Expense>('/expenses', data).then(r => r.data);

export const apiUpdateExpense = (id: string, data: Partial<Expense>): Promise<Expense> =>
  api.put<Expense>(`/expenses/${id}`, data).then(r => r.data);

export const apiDeleteExpense = (id: string): Promise<void> =>
  api.delete(`/expenses/${id}`).then(() => undefined);

// ── Settlements ───────────────────────────────────────────────────────────────
export const fetchSettlements = (): Promise<Settlement[]> =>
  api.get<Settlement[]>('/settlements').then(r => r.data);

export const apiCreateSettlement = (data: Settlement): Promise<Settlement> =>
  api.post<Settlement>('/settlements', data).then(r => r.data);

export const apiUpdateSettlement = (id: string, data: Partial<Settlement>): Promise<Settlement> =>
  api.put<Settlement>(`/settlements/${id}`, data).then(r => r.data);

import type { DeviceContact, UserProfile } from '../types';
import api from './api';

export const fetchContacts = (): Promise<DeviceContact[]> =>
  api.get<DeviceContact[]>('/contacts').then(r => r.data);

export const apiAddContact = (data: {
  name: string;
  phoneNumber: string;
  email: string;
}): Promise<DeviceContact> =>
  api.post<DeviceContact>('/contacts', data).then(r => r.data);

export const apiRemoveContact = (id: string): Promise<void> =>
  api.delete(`/contacts/${id}`).then(() => undefined);

export const fetchAllUsers = (): Promise<UserProfile[]> =>
  api.get<UserProfile[]>('/users').then(r => r.data);

export const searchUsers = (q: string): Promise<UserProfile[]> =>
  api.get<UserProfile[]>('/users/search', { params: { q } }).then(r => r.data);

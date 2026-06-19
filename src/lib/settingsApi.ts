import type { UserProfile } from '../types';
import api from './api';

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  phoneNumber?: string;
  profilePhotoUrl?: string;
  preferredCurrency?: string;
  isAdmin?: boolean;
  notification_push?: boolean;
  notification_email?: boolean;
}

export interface UpdateProfileResponse {
  message: string;
  status: boolean;
  user: UserProfile;
}

export const apiUpdateProfile = (data: UpdateProfilePayload): Promise<UpdateProfileResponse> =>
  api.put<UpdateProfileResponse>('/users/me', data).then(r => r.data);

export const apiGetMe = (): Promise<UserProfile> =>
  api.get<UserProfile>('/users/me').then(r => r.data);

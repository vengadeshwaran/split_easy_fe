import type { PaymentRequest } from '../types';
import api from './api';

export const fetchRequests = (): Promise<PaymentRequest[]> =>
  api.get<PaymentRequest[]>('/payment-requests').then(r => r.data);

export const apiCreateRequest = (data: PaymentRequest): Promise<PaymentRequest> =>
  api.post<PaymentRequest>('/payment-requests', data).then(r => r.data);

export const apiUpdateRequest = (id: string, data: Partial<PaymentRequest>): Promise<PaymentRequest> =>
  api.put<PaymentRequest>(`/payment-requests/${id}`, data).then(r => r.data);

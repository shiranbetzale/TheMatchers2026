export type ContactRequestStatus = 'new' | 'read' | 'handled';

export type ContactRequest = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  status: ContactRequestStatus;
  emailSent?: boolean;
  emailError?: string;
  createdAt?: string;
  readAt?: string;
  handledAt?: string;
};

export const getStatusKey = (status: ContactRequestStatus) => {
  if (status === 'handled') return 'contactRequestHandled';
  if (status === 'read') return 'contactRequestRead';
  return 'contactRequestNew';
};

export const formatDateTime = (value?: string) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getPhoneDigits = (value?: string) =>
  String(value || '').replace(/\D/g, '');

export const getWhatsAppPhone = (value?: string) => {
  const phone = getPhoneDigits(value);
  if (phone.startsWith('972')) return phone;
  if (phone.startsWith('0')) return `972${phone.slice(1)}`;
  return phone;
};

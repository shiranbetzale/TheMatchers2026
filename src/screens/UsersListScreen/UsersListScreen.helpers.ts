export interface User {
  id?: string;
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  role?: UserRole;
  gender?: 'male' | 'female';
}

export type UserRole = 'admin' | 'matchmaker' | 'user';

export type EditableUser = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  role: UserRole;
  gender: 'male' | 'female';
};

export const normalizeRole = (value?: string): UserRole => {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'admin') return 'admin';
  if (normalized === 'matchmaker') return 'matchmaker';
  if (normalized === 'user') return 'user';
  return 'user';
};

export const normalizeGender = (value?: string): 'male' | 'female' => {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'זכר') return 'male';
  if (normalized === 'נקבה') return 'female';
  return normalized === 'male' ? 'male' : 'female';
};

export const normalizeSearchValue = (value?: string) =>
  String(value || '')
    .trim()
    .toLowerCase();

export const normalizePhoneSearchValue = (value?: string) =>
  String(value || '').replace(/\D/g, '');

export const normalizePhoneInput = (value: string) =>
  value.replace(/\D/g, '').slice(0, 10);

export const isValidMobilePhone = (value: string) => /^05\d{8}$/.test(value);

export const isValidEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const getUserId = (user: Partial<User>) =>
  String(user._id || user.id || '');

import React, {useState} from 'react';
import {AxiosError} from 'axios';
import {StackNavigationProp} from '@react-navigation/stack';
import {useFocusEffect} from '@react-navigation/native';

import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';

type NavigationProp = StackNavigationProp<RootStackParamList, 'RegisterUserScreen'>;

export const useRegisterUserForm = (navigation: NavigationProp) => {
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [gender, setGender] = useState<'male' | 'female'>('female');
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      setFullName('');
      setPhone('');
      setEmail('');
      setPassword('');
      setGender('female');
    }, []),
  );

  const handleRegister = async () => {
    if (isSubmitting) {
      return;
    }

    const cleanFullName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanFullName || !cleanPhone || !cleanEmail || !cleanPassword) {
      showMessage({type: 'error', message: t('errorRequiredFields')});
      return;
    }

    if (!/^05\d{8}$/.test(cleanPhone)) {
      showMessage({type: 'error', message: t('invalidPhone')});
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showMessage({type: 'error', message: t('invalidEmail')});
      return;
    }

    if (cleanPassword.length < 6) {
      showMessage({type: 'error', message: t('passwordTooShort')});
      return;
    }

    try {
      setIsSubmitting(true);

      await api.post('/api/users/register', {
        fullName: cleanFullName,
        phone: cleanPhone,
        email: cleanEmail,
        gender,
        password: cleanPassword,
      });

      showMessage({type: 'success', message: t('matchmakerRegistered')});
      navigation.navigate('UsersList');
    } catch (err) {
      const error = err as AxiosError<{message?: string}>;

      if (error.response) {
        // A 5xx message is server-side detail: the app shows its own text.
        const isServerError = (error.response.status ?? 0) >= 500;

        showMessage({
          type: 'error',
          message:
            (!isServerError && error.response.data?.message) || t('errorServer'),
        });
      } else if (error.request) {
        showMessage({type: 'error', message: t('errorNoResponse')});
      } else {
        showMessage({
          type: 'error',
          message: error.message || t('errorGeneric'),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    fullName,
    setFullName,
    phone,
    setPhone,
    email,
    setEmail,
    password,
    setPassword,
    gender,
    setGender,
    isSubmitting,
    handleRegister,
  };
};

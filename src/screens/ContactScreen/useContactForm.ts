import {useEffect, useState} from 'react';
import {AxiosError} from 'axios';

import api from '../../services/api';
import {getSessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {
  ContactDetails,
  ContactResponse,
  EMPTY_CONTACT_DETAILS,
  isValidEmail,
  isValidPhone,
  normalizeIsraeliPhone,
} from './ContactScreen.helpers';

export const useContactForm = () => {
  const {t} = useLanguage();
  const {showMessage} = useMessage();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contactDefaults, setContactDefaults] = useState<ContactDetails>(
    EMPTY_CONTACT_DETAILS,
  );

  useEffect(() => {
    let isMounted = true;

    getSessionUser().then(sessionUser => {
      if (
        !isMounted ||
        !sessionUser ||
        (sessionUser.role !== 'matchmaker' && sessionUser.role !== 'admin')
      ) {
        return;
      }

      const defaults = {
        name: sessionUser.name || '',
        email: sessionUser.email || '',
        phone: normalizeIsraeliPhone(sessionUser.phone),
      };

      setContactDefaults(defaults);
      setName(defaults.name);
      setEmail(defaults.email);
      setPhone(defaults.phone);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const resetForm = () => {
    setName(contactDefaults.name);
    setEmail(contactDefaults.email);
    setPhone(contactDefaults.phone);
    setMessage('');
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      showMessage({type: 'error', message: t('errorRequiredFields')});
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      showMessage({type: 'error', message: t('invalidEmail')});
      return;
    }

    if (!isValidPhone(trimmedPhone)) {
      showMessage({type: 'error', message: t('invalidPhone')});
      return;
    }

    try {
      setIsSubmitting(true);

      await api.post<ContactResponse>('/api/contact', {
        name: trimmedName,
        email: trimmedEmail.toLowerCase(),
        phone: trimmedPhone,
        message: trimmedMessage,
      });

      resetForm();

      showMessage({type: 'success', message: t('contactSent')});
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string;
        error?: string;
        field?: string;
      }>;

      const payload = axiosError.response?.data;

      const serverMessage = payload?.message;

      const fallbackServerReason =
        payload?.error && payload?.field
          ? `${payload.error}: ${payload.field}`
          : payload?.error;

      showMessage({
        type: 'error',
        message:
          serverMessage ||
          fallbackServerReason ||
          axiosError.message ||
          t('contactSendError'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    name,
    setName,
    email,
    setEmail,
    phone,
    setPhone,
    message,
    setMessage,
    isSubmitting,
    handleSubmit,
  };
};

import {useCallback, useMemo, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {AxiosError} from 'axios';

import api from '../../services/api';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {ContactRequest} from './ContactRequestCard.helpers';

export const useContactRequests = () => {
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [updatingId, setUpdatingId] = useState('');

  const fetchRequests = useCallback(async () => {
    try {
      const response = await api.get<{requests: ContactRequest[]}>(
        '/api/contact/requests',
      );
      const nextRequests = Array.isArray(response.data?.requests)
        ? response.data.requests
        : [];

      setRequests(nextRequests);
    } catch (error) {
      const axiosError = error as AxiosError;
      const messageKey =
        axiosError.response?.status === 404
          ? 'contactRequestsEndpointMissing'
          : 'contactRequestsLoadError';

      showMessage({
        type: 'error',
        message: t(messageKey),
      });
    }
  }, [showMessage, t]);

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [fetchRequests]),
  );

  const stats = useMemo(
    () => ({
      total: requests.length,
      unread: requests.filter(request => request.status === 'new').length,
      handled: requests.filter(request => request.status === 'handled').length,
    }),
    [requests],
  );

  const updateRequest = async (request: ContactRequest) => {
    if (updatingId) {
      return;
    }

    try {
      setUpdatingId(request.id);
      const response = await api.patch<{request: ContactRequest}>(
        `/api/contact/requests/${request.id}`,
        {
          action: 'handled',
        },
      );
      const updatedRequest = response.data?.request;

      if (updatedRequest) {
        setRequests(currentRequests =>
          currentRequests.map(item =>
            item.id === request.id ? updatedRequest : item,
          ),
        );
      } else {
        fetchRequests();
      }

      showMessage({
        type: 'success',
        message: t('contactRequestMarkedHandled'),
      });
    } catch (error) {
      const axiosError = error as AxiosError;
      const messageKey =
        axiosError.response?.status === 404
          ? 'contactRequestsEndpointMissing'
          : 'contactRequestUpdateError';

      showMessage({
        type: 'error',
        message: t(messageKey),
      });
    } finally {
      setUpdatingId('');
    }
  };

  return {requests, updatingId, fetchRequests, stats, updateRequest};
};

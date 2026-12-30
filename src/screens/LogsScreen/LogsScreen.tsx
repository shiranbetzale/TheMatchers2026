import React, {useCallback, useMemo, useState} from 'react';
import {FlatList, Text, TextInput, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {AxiosError} from 'axios';
import Clipboard from '@react-native-clipboard/clipboard';

import CustomText from '../../components/CustomText/CustomText';
import CustomButton from '../../components/CustomButton/CustomButton';
import CopyIcon from '../../components/CopyIcon/CopyIcon';
import LegalLinks from '../../components/LegalLinks/LegalLinks';
import HomeScreen from '../HomeScreen/HomeScreen';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import api from '../../services/api';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {styles} from './LogsScreen.style';

type LogItem = {
  id?: string;
  _id?: string;
  action?: string;
  message?: string;
  userName?: string;
  userPhone?: string;
  createdAt?: string;
  timestamp?: string;
  metadata?: Record<string, unknown>;
};

const getLogId = (item: LogItem, index: number) =>
  String(item.id || item._id || item.createdAt || item.timestamp || index);

const getStatusCode = (item: LogItem): number | null => {
  const metaStatus = item.metadata?.statusCode;
  if (typeof metaStatus === 'number') {
    return metaStatus;
  }

  const match = item.message?.match(/status\s+(\d{3})/i);
  return match ? Number(match[1]) : null;
};

const formatDate = (value?: string) => {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('he-IL');
};

const buildLogEntryText = (
  item: LogItem,
  createdAt: string | undefined,
  userLabel: string,
  t: (key: string) => string,
) =>
  [formatDate(createdAt), item.action || t('logsUnknownAction'), item.message, userLabel]
    .filter(Boolean)
    .join('\n');

const matchesSearch = (item: LogItem, query: string) => {
  const statusCode = getStatusCode(item);
  const haystack = [
    item.action,
    item.message,
    item.userName,
    item.userPhone,
    statusCode != null ? String(statusCode) : '',
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
};

const LogsScreen = () => {
  const {t, isRTL} = useLanguage();
  const {showMessage} = useMessage();
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim();
    return query ? logs.filter(item => matchesSearch(item, query)) : logs;
  }, [logs, searchQuery]);

  const handleCopyEntry = useCallback(
    (item: LogItem, createdAt: string | undefined, userLabel: string) => {
      Clipboard.setString(buildLogEntryText(item, createdAt, userLabel, t));
      showMessage({type: 'success', message: t('logEntryCopied')});
    },
    [showMessage, t],
  );

  const fetchLogs = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const response = await api.get('/api/logs');
      const nextLogs = Array.isArray(response.data?.logs)
        ? response.data.logs
        : Array.isArray(response.data)
          ? response.data
          : [];

      setLogs(nextLogs);
    } catch (error) {
      const axiosError = error as AxiosError;
      const messageKey =
        axiosError.response?.status === 404
          ? 'logsEndpointMissing'
          : 'logsLoadError';

      showMessage({
        type: 'error',
        message: t(messageKey),
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [showMessage, t]);

  useFocusEffect(
    useCallback(() => {
      fetchLogs();
    }, [fetchLogs]),
  );

  return (
    <HomeScreen
      disableScroll
      pinChildren={
        <View style={styles.headerWrapper}>
          <CustomText text="logs" customStyle={styles.title} />
          <CustomText text="logsSubtitle" customStyle={styles.subtitle} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('logsSearchPlaceholder')}
            placeholderTextColor={Colors.placeholder}
            textAlign={isRTL ? 'right' : 'left'}
            accessibilityLabel={t('logsSearchPlaceholder')}
          />
        </View>
      }>
      <View style={styles.container}>
        <FlatList
          data={filteredLogs}
          keyExtractor={getLogId}
          refreshing={isRefreshing}
          onRefresh={fetchLogs}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={<LegalLinks />}
          renderItem={({item}) => {
            const createdAt = item.createdAt || item.timestamp;
            const userLabel = [item.userName, item.userPhone]
              .filter(Boolean)
              .join(' · ');
            const statusCode = getStatusCode(item);
            const isSuccessStatus =
              statusCode !== null && statusCode >= 200 && statusCode < 300;
            const isErrorStatus = statusCode !== null && statusCode >= 400;

            return (
              <WhiteCard customStyle={styles.card}>
                <View
                  style={[styles.cardRow, isRTL ? styles.rowReverse : styles.row]}>
                  <View style={styles.cardBody}>
                    <View style={styles.cardHeader}>
                      {createdAt ? (
                        <Text style={styles.dateText}>{formatDate(createdAt)}</Text>
                      ) : null}
                      <CustomText
                        text={item.action || 'logsUnknownAction'}
                        customStyle={styles.actionText}
                      />
                    </View>

                    {item.message ? (
                      <Text
                        style={[
                          styles.messageText,
                          isSuccessStatus && styles.messageTextSuccess,
                          isErrorStatus && styles.messageTextError,
                        ]}>
                        {item.message}
                      </Text>
                    ) : null}

                    {userLabel ? (
                      <Text style={styles.metaText}>{userLabel}</Text>
                    ) : null}
                  </View>

                  <CustomButton
                    variant="icon"
                    accessibilityLabel={t('copyLogEntry')}
                    style={styles.iconButton}
                    onPress={() => handleCopyEntry(item, createdAt, userLabel)}>
                    <CopyIcon />
                  </CustomButton>
                </View>
              </WhiteCard>
            );
          }}
          ListEmptyComponent={
            <WhiteCard customStyle={styles.emptyCard}>
              <CustomText
                text={searchQuery.trim() ? 'logsNoSearchResults' : 'logsEmpty'}
                customStyle={styles.emptyText}
              />
            </WhiteCard>
          }
        />
      </View>
    </HomeScreen>
  );
};

export default LogsScreen;

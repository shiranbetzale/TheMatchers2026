import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import CalendarIcon from '../../assets/images/datePicker.svg';
import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import api from '../../services/api';
import {getSessionUser, SessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {hasMeetingToday} from './todayMeetings';
import {styles} from './CalendarHeaderButton.style';

// Screens where the header calendar is not shown.
const HIDDEN_ROUTES = ['Login', 'OnBoarding', 'Wizard'];

type CalendarHeaderButtonProps = {
  routeName: string;
  onPress: () => void;
};

// Calendar icon for the header. A green dot means a meeting today, a red dot
// means none. Shown to admins and matchmakers only.
const CalendarHeaderButton = ({routeName, onPress}: CalendarHeaderButtonProps) => {
  const {t} = useLanguage();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [hasToday, setHasToday] = useState<boolean | null>(null);

  useEffect(() => {
    getSessionUser()
      .then(setSessionUser)
      .catch(() => setSessionUser(null));
  }, []);

  const isAllowedRole =
    sessionUser?.role === 'admin' || sessionUser?.role === 'matchmaker';
  const isVisible = isAllowedRole && !HIDDEN_ROUTES.includes(routeName);

  useEffect(() => {
    if (!isVisible || !sessionUser) {
      return;
    }

    let isActive = true;

    api
      .get('/api/profiles')
      .then(response => {
        const profiles = Array.isArray(response.data?.profiles)
          ? response.data.profiles
          : [];

        if (isActive) {
          setHasToday(hasMeetingToday(profiles, sessionUser));
        }
      })
      .catch(() => {
        if (isActive) {
          setHasToday(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [isVisible, routeName, sessionUser]);

  if (!isVisible) {
    return null;
  }

  return (
    <CustomButton
      variant="icon"
      testID="button-calendarHeader"
      accessibilityLabel={t('matchmakerCalendar')}
      onPress={onPress}
      icon={
        <View style={styles.iconWrap}>
          <CalendarIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
          {hasToday === null ? null : (
            <View
              testID={hasToday ? 'calendar-dot-today' : 'calendar-dot-none'}
              style={[styles.dot, hasToday ? styles.dotToday : styles.dotNone]}
            />
          )}
        </View>
      }
    />
  );
};

export default CalendarHeaderButton;

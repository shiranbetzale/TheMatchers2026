import React, {useEffect, useState} from 'react';
import {AppState, View} from 'react-native';
import CalendarIcon from '../../assets/images/datePicker.svg';
import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import api from '../../services/api';
import {onProfilesChanged} from '../../services/profileChanges';
import {getSessionUser, SessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {hasMeetingToday} from './todayMeetings';
import {styles} from './CalendarHeaderButton.style';

// Screens where the header calendar is not shown.
const HIDDEN_ROUTES = ['Login', 'OnBoarding', 'Wizard'];

type CalendarHeaderButtonProps = {
  routeName: string;
  // The navigation of the screen this header belongs to.
  navigation: {
    isFocused: () => boolean;
    addListener: (event: 'focus', listener: () => void) => () => void;
  };
  onPress: () => void;
};

// Calendar icon for the header. A green dot means a meeting today, a red dot
// means none. Shown to admins and matchmakers only.
const CalendarHeaderButton = ({
  routeName,
  navigation,
  onPress,
}: CalendarHeaderButtonProps) => {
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

  // Every screen has its own header, and it stays mounted. What it shows is read
  // again when its screen is returned to, and, while it is the screen in front,
  // after a card is written or the app comes back from the background.
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    const refresh = () => setRefreshCount(count => count + 1);
    const refreshIfInFront = () => {
      if (navigation.isFocused()) {
        refresh();
      }
    };

    const stopFocus = navigation.addListener('focus', refresh);
    const stopChanges = onProfilesChanged(refreshIfInFront);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshIfInFront();
      }
    });

    return () => {
      stopFocus();
      stopChanges();
      appState.remove();
    };
  }, [isVisible, navigation]);

  useEffect(() => {
    if (!isVisible || !sessionUser) {
      return;
    }

    let isActive = true;

    api
      // In the background: an indicator must not cover the screen it sits on.
      .get('/api/profiles', {skipLoader: true, silentNetworkError: true})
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
  }, [isVisible, sessionUser, refreshCount]);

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

import {useEffect, useMemo, useState} from 'react';
import {FirebaseAuthTypes} from '@react-native-firebase/auth';
import {CommonActions, useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {getSessionRole, getSessionUser, isSessionValid} from '../../services/session';
import {warmBackend} from '../../services/api';

export type LoginMode = 'matchmaker' | 'candidate';

export const useLoginState = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();

  const [activeMode, setActiveMode] = useState<LoginMode>('matchmaker');
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [matchmakerCode, setMatchmakerCode] = useState('');
  const [candidateCode, setCandidateCode] = useState('');
  const [candidateCodeModalVisible, setCandidateCodeModalVisible] =
    useState(false);
  const [pendingCandidatePhone, setPendingCandidatePhone] = useState('');
  const [pendingMatchmakerPhone, setPendingMatchmakerPhone] = useState('');
  // Translation key of the error shown inside the verification modal, if any.
  const [candidateSendErrorKey, setCandidateSendErrorKey] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [candidateConfirmation, setCandidateConfirmation] =
    useState<FirebaseAuthTypes.ConfirmationResult | null>(null);

  const tabModes = useMemo<LoginMode[]>(() => ['matchmaker', 'candidate'], []);

  const tabs = useMemo(
    () =>
      tabModes.map(mode => ({
        label: mode === 'matchmaker' ? 'matchmakerTab' : 'shidduchTab',
      })),
    [tabModes],
  );

  const activeTab = tabModes.indexOf(activeMode);
  const isMatchmakerLogin = activeMode === 'matchmaker';

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timeout = setTimeout(
      () => setResendCooldown(current => Math.max(0, current - 1)),
      1000,
    );

    return () => clearTimeout(timeout);
  }, [resendCooldown]);

  useEffect(() => {
    let isMounted = true;

    void warmBackend();

    const redirectActiveSession = async () => {
      const validSession = await isSessionValid();

      if (!isMounted || !validSession) {
        return;
      }

      const [sessionRole, sessionUser] = await Promise.all([
        getSessionRole(),
        getSessionUser(),
      ]);

      if (!isMounted) {
        return;
      }

      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes:
            sessionRole === 'user'
              ? [
                  {
                    name: 'Wizard',
                    params: {
                      mode: 'create',
                      resetToken: Date.now(),
                      candidatePhone: sessionUser?.phone,
                    },
                  },
                ]
              : [{name: 'MainScreen'}],
        }),
      );
    };

    redirectActiveSession();

    return () => {
      isMounted = false;
    };
  }, [navigation]);

  const handleTabPress = (index: number) => {
    const nextMode = tabModes[index];

    if (!nextMode) {
      return;
    }

    setActiveMode(nextMode);

    setPassword('');
    setMatchmakerCode('');
  };

  return {
    navigation,
    langModalVisible,
    setLangModalVisible,
    isSubmitting,
    setIsSubmitting,
    mobile,
    setMobile,
    password,
    setPassword,
    matchmakerCode,
    setMatchmakerCode,
    candidateCode,
    setCandidateCode,
    candidateCodeModalVisible,
    setCandidateCodeModalVisible,
    pendingCandidatePhone,
    setPendingCandidatePhone,
    pendingMatchmakerPhone,
    setPendingMatchmakerPhone,
    candidateSendErrorKey,
    setCandidateSendErrorKey,
    resendCooldown,
    setResendCooldown,
    candidateConfirmation,
    setCandidateConfirmation,
    tabs,
    activeTab,
    isMatchmakerLogin,
    handleTabPress,
  };
};

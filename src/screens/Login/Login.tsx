import React from 'react';
import {Text, View} from 'react-native';

import HomeScreen from '../HomeScreen/HomeScreen';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import CustomText from '../../components/CustomText/CustomText';
import CustomInput from '../../components/CustomInput/CustomInput';
import CustomButton from '../../components/CustomButton/CustomButton';
import LegalLinks from '../../components/LegalLinks/LegalLinks';
import NotificationConsent from '../../components/LegalLinks/NotificationConsent';
import {useNotificationConsent} from './useNotificationConsent';
import CustomTab from '../../components/CustomTab/CustomTab';
import GlobeSvg from '../../assets/images/globe.svg';

import {styles} from './Login.style';
import {useLanguage} from '../../utils/LanguageProvider';
import Colors from '../../utils/Colors';
import LoginModals from './LoginModals';
import {useLoginState} from './useLoginState';
import {useLoginSubmit} from './useLoginSubmit';
import {useCandidateVerification} from './useCandidateVerification';

const Login = () => {
  const {t, language, isRTL} = useLanguage();
  const state = useLoginState();
  const {
    langModalVisible,
    setLangModalVisible,
    isSubmitting,
    mobile,
    setMobile,
    password,
    setPassword,
    matchmakerCode,
    setMatchmakerCode,
    candidateCode,
    setCandidateCode,
    candidateCodeModalVisible,
    candidateSendErrorKey,
    candidateConfirmation,
    resendCooldown,
    tabs,
    activeTab,
    isMatchmakerLogin,
    handleTabPress,
  } = state;

  const notificationConsent = useNotificationConsent(isMatchmakerLogin);
  const {handleLoginApp} = useLoginSubmit(
    state,
    notificationConsent.persistAfterAuth,
  );
  const {
    handleResendCandidateCode,
    handleVerifyCandidateCode,
    closeCandidateCodeModal,
  } = useCandidateVerification(state, notificationConsent.persistAfterAuth);

  return (
    <>
      <View style={styles.container}>
        <HomeScreen>
          <View style={styles.langSwitchContainer}>
            <CustomButton
              variant="ghost"
              onPress={() => setLangModalVisible(true)}
              style={styles.langSwitchButton}
              accessibilityLabel={t('selectLanguage')}>
              <View
                style={[
                  styles.langRow,
                  isRTL ? styles.rowReverse : styles.row,
                ]}>
                <GlobeSvg width={16} height={16} color={Colors.darkGreen} />
                <Text style={styles.langSwitchText}>
                  {language.toUpperCase()}
                </Text>
              </View>
            </CustomButton>
          </View>

          <WhiteCard customStyle={styles.whiteCardContainer}>
            <View style={styles.formContent}>
              <View style={styles.heroContent}>
                <View style={styles.brandMark}>
                  <Text style={styles.brandMarkText}>TM</Text>
                </View>

                <CustomText text="loginEyebrow" customStyle={styles.eyebrow} />
                <CustomText text="welcome" customStyle={styles.title} />
                <CustomText
                  text="loginSubtitle"
                  customStyle={styles.subtitle}
                />
              </View>

              <CustomTab
                tabs={tabs}
                activeTab={activeTab}
                onTabPress={handleTabPress}
              />

              <View style={styles.space}>
                <CustomInput
                  placeholder="phoneNumber"
                  keyboardType="phone-pad"
                  inputMode="tel"
                  onlyDigits
                  maxLength={10}
                  value={mobile}
                  onChangeText={setMobile}
                />
              </View>

              <View style={styles.space}>
                {isMatchmakerLogin ? (
                  <CustomInput
                    placeholder="password"
                    keyboardType="default"
                    secureTextEntry
                    allowToggleSecure
                    value={password}
                    onChangeText={setPassword}
                  />
                ) : (
                  <CustomInput
                    placeholder="matchmakerCode"
                    keyboardType="phone-pad"
                    inputMode="tel"
                    onlyDigits
                    maxLength={10}
                    value={matchmakerCode}
                    onChangeText={setMatchmakerCode}
                  />
                )}
              </View>

              {notificationConsent.isRequired ? (
                <View style={styles.space}>
                  <NotificationConsent
                    checked={notificationConsent.checked}
                    isMatchmaker={isMatchmakerLogin}
                    onToggle={notificationConsent.toggle}
                  />
                </View>
              ) : null}

              <View style={styles.space}>
                <CustomButton
                  text="login"
                  onPress={handleLoginApp}
                  isDisabled={isSubmitting || !notificationConsent.canSubmit}
                  customStyle={styles.loginButton}
                  customTextStyle={styles.loginButtonText}
                />
              </View>

              <LegalLinks />
            </View>
          </WhiteCard>
        </HomeScreen>
      </View>

      <LoginModals
        languageVisible={langModalVisible}
        codeVisible={candidateCodeModalVisible}
        code={candidateCode}
        sendErrorKey={candidateSendErrorKey}
        canConfirm={Boolean(candidateConfirmation)}
        resendCooldown={resendCooldown}
        isSubmitting={isSubmitting}
        onCloseLanguage={() => setLangModalVisible(false)}
        onCloseCode={closeCandidateCodeModal}
        onChangeCode={setCandidateCode}
        onResendCode={handleResendCandidateCode}
        onVerifyCode={handleVerifyCandidateCode}
      />
    </>
  );
};

export default Login;

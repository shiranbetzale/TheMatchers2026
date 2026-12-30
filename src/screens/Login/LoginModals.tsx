import React from 'react';

import {useLanguage} from '../../utils/LanguageProvider';
import LanguageModal from './LanguageModal';
import CandidateCodeModal from './CandidateCodeModal';

type LoginModalsProps = {
  languageVisible: boolean;
  codeVisible: boolean;
  code: string;
  sendErrorKey: string;
  canConfirm: boolean;
  resendCooldown: number;
  isSubmitting: boolean;
  onCloseLanguage: () => void;
  onCloseCode: () => void;
  onChangeCode: (value: string) => void;
  onResendCode: () => void;
  onVerifyCode: () => void;
};

const LoginModals = ({
  languageVisible,
  codeVisible,
  code,
  sendErrorKey,
  canConfirm,
  resendCooldown,
  isSubmitting,
  onCloseLanguage,
  onCloseCode,
  onChangeCode,
  onResendCode,
  onVerifyCode,
}: LoginModalsProps) => {
  const {t, language, changeLanguage, isRTL} = useLanguage();

  return (
    <>
      <LanguageModal
        visible={languageVisible}
        language={language}
        changeLanguage={changeLanguage}
        t={t}
        onClose={onCloseLanguage}
      />

      <CandidateCodeModal
        visible={codeVisible}
        code={code}
        sendErrorKey={sendErrorKey}
        canConfirm={canConfirm}
        resendCooldown={resendCooldown}
        isSubmitting={isSubmitting}
        isRTL={isRTL}
        t={t}
        onClose={onCloseCode}
        onChangeCode={onChangeCode}
        onResendCode={onResendCode}
        onVerifyCode={onVerifyCode}
      />
    </>
  );
};

export default LoginModals;

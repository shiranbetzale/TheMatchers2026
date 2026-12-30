import {useCallback, useEffect, useState} from 'react';

import {
  hasNotificationConsent,
  saveNotificationConsent,
} from '../../components/LegalLinks/notificationConsentStorage';

// The consent is asked only until the user accepts it once on this device.
export const useNotificationConsent = (isMatchmaker: boolean) => {
  const [alreadyAccepted, setAlreadyAccepted] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;

    setAlreadyAccepted(null);
    setChecked(false);

    hasNotificationConsent(isMatchmaker)
      .then(value => {
        if (active) {
          setAlreadyAccepted(value);
        }
      })
      .catch(() => {
        if (active) {
          setAlreadyAccepted(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isMatchmaker]);

  const toggle = useCallback(() => {
    setChecked(current => !current);
  }, []);

  // Called only after a successful sign-in, so a failed attempt does not
  // count as consent.
  const persistAfterAuth = useCallback(() => {
    if (alreadyAccepted === false && checked) {
      saveNotificationConsent(isMatchmaker).catch(() => undefined);
    }
  }, [alreadyAccepted, checked, isMatchmaker]);

  return {
    isRequired: alreadyAccepted === false,
    checked,
    toggle,
    persistAfterAuth,
    canSubmit:
      alreadyAccepted === true || (alreadyAccepted === false && checked),
  };
};

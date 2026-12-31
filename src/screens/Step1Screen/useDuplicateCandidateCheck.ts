import {useEffect, useState} from 'react';
import api from '../../services/api';

const DEBOUNCE_MS = 400;
const MIN_DIGITS = 9;

type UseDuplicateCandidateCheckArgs = {
  fullName: string;
  phone: string;
  isEnabled: boolean;
};

// True when a candidate with this name and phone is already in the system.
// Runs quietly while the form is filled. A failed check shows nothing, because
// the server checks again when the candidate is saved.
export const useDuplicateCandidateCheck = ({
  fullName,
  phone,
  isEnabled,
}: UseDuplicateCandidateCheckArgs) => {
  // Each answer is kept with the values it was asked for, so an old answer never
  // applies to a different name or phone number.
  const [answer, setAnswer] = useState<{key: string; exists: boolean} | null>(
    null,
  );

  const name = fullName.trim();
  const digits = phone.replace(/\D/g, '');
  const isReady = isEnabled && name.length > 0 && digits.length >= MIN_DIGITS;
  const key = `${name}|${phone}`;

  useEffect(() => {
    if (!isReady) {
      return undefined;
    }

    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get<{exists: boolean}>(
          '/api/profiles/duplicate-check',
          {
            params: {fullName: name, phone},
            skipLoader: true,
            silentNetworkError: true,
          },
        );

        if (isCurrent) {
          setAnswer({key, exists: Boolean(response.data?.exists)});
        }
      } catch {
        if (isCurrent) {
          setAnswer({key, exists: false});
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isReady, name, phone, key]);

  return isReady && answer?.key === key && answer.exists;
};

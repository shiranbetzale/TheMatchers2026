import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  isCandidateAlreadyRegistered,
  registerCandidateIdentity,
} from './candidateRegistry';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('candidateRegistry', () => {
  test('a candidate that was never registered is not flagged as a duplicate', async () => {
    await expect(
      isCandidateAlreadyRegistered({fullName: 'מועמד', phone: '0500000001'}),
    ).resolves.toBe(false);
  });

  test('detects a duplicate by phone number regardless of formatting', async () => {
    await registerCandidateIdentity({fullName: 'מועמד א', phone: '050-000-0002'});

    await expect(
      isCandidateAlreadyRegistered({fullName: 'שם אחר', phone: '0500000002'}),
    ).resolves.toBe(true);
  });

  test('detects a duplicate by full name, case-insensitively', async () => {
    await registerCandidateIdentity({fullName: 'David Cohen', phone: '0500000003'});

    await expect(
      isCandidateAlreadyRegistered({fullName: '  DAVID cohen  ', phone: '0500000099'}),
    ).resolves.toBe(true);
  });

  test('registering multiple candidates keeps earlier entries intact', async () => {
    await registerCandidateIdentity({fullName: 'א', phone: '0500000004'});
    await registerCandidateIdentity({fullName: 'ב', phone: '0500000005'});

    await expect(
      isCandidateAlreadyRegistered({phone: '0500000004'}),
    ).resolves.toBe(true);
    await expect(
      isCandidateAlreadyRegistered({phone: '0500000005'}),
    ).resolves.toBe(true);
  });
});

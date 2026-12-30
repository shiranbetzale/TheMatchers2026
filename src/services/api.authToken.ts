import {readSessionRecord} from './sessionStore';

export const loadAuthToken = async (): Promise<string | null> => {
  const record = await readSessionRecord();
  return record?.expiresAt && record.expiresAt > Date.now()
    ? record.token ?? null
    : null;
};

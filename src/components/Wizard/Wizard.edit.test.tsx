import React from 'react';
import {act, fireEvent, render, renderHook, screen} from '@testing-library/react-native';
import Wizard from './Wizard';
import {useWizardFormState} from './useWizardFormState';
import api from '../../services/api';

let mockParams: Record<string, unknown> = {};
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  setOptions: jest.fn(),
  canGoBack: () => true,
  addListener: () => jest.fn(),
};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => mockNavigation,
  useRoute: () => ({params: mockParams}),
  useFocusEffect: jest.fn(),
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn(), put: jest.fn(), post: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionRole: jest.fn(() => Promise.resolve('admin')),
  getSessionUser: jest.fn(() => Promise.resolve({id: 'u1'})),
  hasAcceptedCommitment: jest.fn(() => Promise.resolve(true)),
  saveCommitmentAccepted: jest.fn(),
  clearSession: jest.fn(),
  endSession: jest.fn(),
}));

const profile = {
  _id: 'p1',
  fullName: 'שרה כהן',
  // Not part of the card summary: only the full profile has these.
  firstName: 'רבקה',
  lastName: 'לוי',
  phone: '0501234567',
  gender: 'female',
};
const card = {profileId: 'p1', name: 'שרה כהן', phone: '0501234567'};
// A refetched list hands over a new card object on each visit.
const openEdit = () => ({mode: 'edit', profileId: 'p1', card: {...card}});

const mockGet = api.get as jest.Mock;
const respond = (url: string) =>
  Promise.resolve({
    data: url === '/api/profiles/p1' ? {profile} : {profiles: [], users: []},
  });

describe('opening a saved card for editing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGet.mockImplementation(respond);
    mockParams = openEdit();
  });

  it('fills fields that only the full profile has', async () => {
    await render(<Wizard />);

    expect(await screen.findByDisplayValue('רבקה')).toBeTruthy();
  });

  it('fills them again when the same card is reopened', async () => {
    const view = await render(<Wizard />);
    await screen.findByDisplayValue('רבקה');

    mockParams = openEdit();
    await view.rerender(<Wizard />);

    expect(await screen.findByDisplayValue('רבקה')).toBeTruthy();
  });

  it('drops unsaved typing when the card is reopened', async () => {
    const view = await render(<Wizard />);
    await fireEvent.changeText(
      await screen.findByDisplayValue('רבקה'),
      'לא נשמר',
    );

    mockParams = openEdit();
    await view.rerender(<Wizard />);

    expect(await screen.findByDisplayValue('רבקה')).toBeTruthy();
  });

  it.each([
    ['has loaded', false, true],
    ['failed to load', true, false],
  ])('allows saving only when the full profile %s', async (_, fails, allowed) => {
    mockGet.mockImplementation((url: string) =>
      url === '/api/profiles/p1' && fails
        ? Promise.reject(new Error('offline'))
        : respond(url),
    );
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    const {result} = await renderHook(() => useWizardFormState());
    await act(async () => {});

    expect(result.current.isStepComplete(3)).toBe(allowed);
  });
});

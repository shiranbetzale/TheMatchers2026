import React from 'react';
import {act, render} from '@testing-library/react-native';
import Step1Screen from './Step1Screen';
import {WizardStepComponentProps} from '../../components/Wizard/Wizard.type';
import {getSessionUser} from '../../services/session';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from '../../services/wizardDraft';

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(() => Promise.resolve(null)),
}));

jest.mock('../../services/wizardDraft', () => ({
  loadCandidateWizardDraft: jest.fn(() => Promise.resolve(null)),
  saveCandidateWizardDraft: jest.fn(() => Promise.resolve()),
}));

const buildProps = (
  overrides: Partial<WizardStepComponentProps> = {},
): WizardStepComponentProps => ({
  values: {},
  fieldErrors: {},
  onChange: jest.fn(),
  onChangeMany: jest.fn(),
  ...overrides,
});

describe('Step1Screen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders without throwing with empty values', async () => {
    let component;
    await act(async () => {
      component = await render(<Step1Screen {...buildProps()} />);
    });
    expect(component).toBeTruthy();
  });

  it('renders without throwing when candidate values are already present', async () => {
    let component;
    await act(async () => {
      component = await render(
        <Step1Screen
          {...buildProps({values: {fullName: 'Dana', gender: 'female'}})}
        />,
      );
    });
    expect(component).toBeTruthy();
    expect(loadCandidateWizardDraft).not.toHaveBeenCalled();
  });
});

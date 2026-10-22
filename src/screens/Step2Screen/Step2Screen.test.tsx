import React from 'react';
import {render} from '@testing-library/react-native';
import Step2Screen from './Step2Screen';
import {WizardStepComponentProps} from '../../components/Wizard/Wizard.type';

const buildProps = (
  overrides: Partial<WizardStepComponentProps> = {},
): WizardStepComponentProps => ({
  values: {},
  fieldErrors: {},
  onChange: jest.fn(),
  onChangeMany: jest.fn(),
  ...overrides,
});

describe('Step2Screen', () => {
  it('renders without throwing with empty values', async () => {
    const component = await render(<Step2Screen {...buildProps()} />);
    expect(component).toBeTruthy();
  });

  it('renders without throwing when gender-dependent values are set', async () => {
    const component = await render(
      <Step2Screen
        {...buildProps({
          values: {gender: 'male', genderOptionId: '1', status: 'divorcedStatus'},
        })}
      />,
    );
    expect(component).toBeTruthy();
  });
});

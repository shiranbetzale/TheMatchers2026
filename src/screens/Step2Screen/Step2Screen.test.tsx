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

  it.each([
    ['only other statuses are selected', '["1","2","3"]', true],
    ['the selection is emptied', '[]', true],
    ['a "with children" status is among several', '["2","4"]', false],
  ])('handles a stored children count when %s', async (_, matchStatus, clears) => {
    const onChangeMany = jest.fn();

    await render(
      <Step2Screen
        {...buildProps({
          values: {matchStatus, matchCountOfChildren: '[0,3]'},
          onChangeMany,
        })}
      />,
    );

    if (clears) {
      expect(onChangeMany).toHaveBeenCalledWith({matchCountOfChildren: ''});
    } else {
      expect(onChangeMany).not.toHaveBeenCalled();
    }
  });
});

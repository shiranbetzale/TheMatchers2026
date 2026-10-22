import React from 'react';
import {render} from '@testing-library/react-native';
import Step3Screen from './Step3Screen';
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

describe('Step3Screen', () => {
  it('renders without throwing when there are no images yet', async () => {
    const component = await render(<Step3Screen {...buildProps()} />);
    expect(component).toBeTruthy();
  });

  it('renders existing images from values without throwing', async () => {
    const images = JSON.stringify([{uri: 'file://photo1.jpg'}]);
    const component = await render(
      <Step3Screen {...buildProps({values: {images}})} />,
    );
    expect(component).toBeTruthy();
  });
});

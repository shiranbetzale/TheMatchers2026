import React from 'react';
import {render} from '@testing-library/react-native';
import CloseIcon from './CloseIcon';
import Colors from '../../utils/Colors';
import {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import {getByType} from '../../testUtils/hostQueries';

describe('CloseIcon', () => {
  it('renders with default color and size', async () => {
    await render(<CloseIcon />);
    const svg = getByType('SvgMock' as any);
    expect(svg.props.color).toBe(Colors.darkGreen);
    expect(svg.props.width).toBe(BUTTON_ICON_SIZE);
    expect(svg.props.height).toBe(BUTTON_ICON_SIZE);
  });

  it('renders with custom color and size', async () => {
    await render(<CloseIcon color="#ff0000" size={40} />);
    const svg = getByType('SvgMock' as any);
    expect(svg.props.color).toBe('#ff0000');
    expect(svg.props.width).toBe(40);
    expect(svg.props.height).toBe(40);
  });
});

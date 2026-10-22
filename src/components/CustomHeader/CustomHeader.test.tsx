import React from 'react';
import {Text} from 'react-native';
import {render, fireEvent} from '@testing-library/react-native';
import CustomHeader from './CustomHeader';
import {styles} from './CustomHeader.style';
import {getByProps} from '../../testUtils/hostQueries';

describe('CustomHeader', () => {
  it('renders without crashing given minimal props', async () => {
    const {toJSON} = await render(<CustomHeader headerBtns={[]} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders the title when provided', async () => {
    const {getByText} = await render(<CustomHeader headerBtns={[]} title="Home" />);
    expect(getByText('Home')).toBeTruthy();
  });

  it('does not render a title container when title is missing', async () => {
    const {queryByText} = await render(<CustomHeader headerBtns={[]} />);
    expect(queryByText('Home')).toBeNull();
  });

  it('renders each header button and fires its onPress', async () => {
    const onPress1 = jest.fn();
    const onPress2 = jest.fn();
    const {getByLabelText} = await render(
      <CustomHeader
        headerBtns={[
          {accessibilityLabel: 'menu', onPress: onPress1, comp: <Text>M</Text>},
          {accessibilityLabel: 'search', onPress: onPress2, comp: <Text>S</Text>},
        ]}
      />,
    );
    await fireEvent.press(getByLabelText('menu'));
    expect(onPress1).toHaveBeenCalledTimes(1);
    expect(onPress2).not.toHaveBeenCalled();

    await fireEvent.press(getByLabelText('search'));
    expect(onPress2).toHaveBeenCalledTimes(1);
  });

  it('applies headerLeft style variant when actionsPosition is left', async () => {
    await render(
      <CustomHeader headerBtns={[]} actionsPosition="left" />,
    );
    const header = getByProps({style: [styles.header, styles.headerLeft]});
    expect(header).toBeTruthy();
  });
});

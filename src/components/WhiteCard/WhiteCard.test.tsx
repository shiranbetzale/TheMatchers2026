import React from 'react';
import {Text} from 'react-native';
import {render} from '@testing-library/react-native';
import WhiteCard from './WhiteCard';

describe('WhiteCard', () => {
  it('renders children without crashing', async () => {
    const {getByText} = await render(
      <WhiteCard>
        <Text>child content</Text>
      </WhiteCard>,
    );
    expect(getByText('child content')).toBeTruthy();
  });

  it('applies customStyle to the wrapping view', async () => {
    const {getByTestId} = await render(
      <WhiteCard customStyle={{marginTop: 5}}>
        <Text testID="inner">inner</Text>
      </WhiteCard>,
    );
    const view = getByTestId('inner').parent;
    const flatStyle = [].concat(view?.props.style).flat(Infinity);
    expect(flatStyle.some(style => style?.marginTop === 5)).toBe(true);
  });
});

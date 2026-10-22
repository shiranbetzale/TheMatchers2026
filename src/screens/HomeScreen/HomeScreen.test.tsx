import React from 'react';
import {Text} from 'react-native';
import {render} from '@testing-library/react-native';
import HomeScreen from './HomeScreen';

describe('HomeScreen', () => {
  it('renders its children', async () => {
    const {getByText} = await render(
      <HomeScreen>
        <Text>child content</Text>
      </HomeScreen>,
    );

    expect(getByText('child content')).toBeTruthy();
  });

  it('renders pinned children alongside scrollable children', async () => {
    const {getByText} = await render(
      <HomeScreen pinChildren={<Text>pinned content</Text>}>
        <Text>child content</Text>
      </HomeScreen>,
    );

    expect(getByText('pinned content')).toBeTruthy();
    expect(getByText('child content')).toBeTruthy();
  });

  it('renders children without crashing when scrolling is disabled', async () => {
    const {getByText} = await render(
      <HomeScreen disableScroll>
        <Text>static content</Text>
      </HomeScreen>,
    );

    expect(getByText('static content')).toBeTruthy();
  });

  it('renders children without crashing when background shapes are hidden', async () => {
    const {getByText} = await render(
      <HomeScreen hideBackgroundShapes>
        <Text>plain content</Text>
      </HomeScreen>,
    );

    expect(getByText('plain content')).toBeTruthy();
  });
});

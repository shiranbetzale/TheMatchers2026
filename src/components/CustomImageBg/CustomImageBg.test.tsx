import React from 'react';
import {Text} from 'react-native';
import {render} from '@testing-library/react-native';
import CustomImageBg from './CustomImageBg';
import {getByType} from '../../testUtils/hostQueries';

describe('CustomImageBg', () => {
  it('renders without crashing given minimal props', async () => {
    const {toJSON} = await render(<CustomImageBg src={{uri: 'a.jpg'}} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders children', async () => {
    const {getByText} = await render(
      <CustomImageBg src={{uri: 'a.jpg'}}>
        <Text>overlay content</Text>
      </CustomImageBg>,
    );
    expect(getByText('overlay content')).toBeTruthy();
  });

  it('passes src as the image source', async () => {
    await render(
      <CustomImageBg src={{uri: 'photo.jpg'}} />,
    );
    const bg = getByType('Image' as any);
    expect(bg.props.source).toEqual({uri: 'photo.jpg'});
  });
});

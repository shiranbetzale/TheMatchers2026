import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomImage, {HIGH_QUALITY_IMAGE_PROPS} from './CustomImage';
import {getByType} from '../../testUtils/hostQueries';

describe('CustomImage', () => {
  it('renders with the given src', async () => {
    await render(
      <CustomImage src="https://example.com/photo.jpg" />,
    );
    const image = getByType('Image' as any);
    expect(image.props.source).toEqual({uri: 'https://example.com/photo.jpg'});
  });

  it('falls back to default image when src is empty', async () => {
    await render(<CustomImage src="" />);
    const image = getByType('Image' as any);
    expect(image.props.source.uri).toBeTruthy();
    expect(image.props.source.uri).not.toBe('');
  });

  it('falls back to default image after an error event', async () => {
    await render(
      <CustomImage src="https://example.com/broken.jpg" />,
    );
    const image = getByType('Image' as any);
    await fireEvent(image, 'error');
    const imageAfterError = getByType('Image' as any);
    expect(imageAfterError.props.source.uri).not.toBe(
      'https://example.com/broken.jpg',
    );
  });

  it('sets accessibility props only when accessibilityLabel is provided', async () => {
    const {rerender} = await render(<CustomImage src="a.jpg" />);
    expect(getByType('Image' as any).props.accessible).toBe(false);

    await rerender(<CustomImage src="a.jpg" accessibilityLabel="profile photo" />);
    const image = getByType('Image' as any);
    expect(image.props.accessible).toBe(true);
    expect(image.props.accessibilityLabel).toBe('profile photo');
  });

  it('applies the high quality image props', async () => {
    await render(<CustomImage src="a.jpg" />);
    const image = getByType('Image' as any);
    expect(image.props.resizeMethod).toBe(HIGH_QUALITY_IMAGE_PROPS.resizeMethod);
  });
});

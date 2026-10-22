import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomImageSlider from './CustomImageSlider';
import {styles} from './CustomImageSlider.style';
import {getAllByType, getByType} from '../../testUtils/hostQueries';

describe('CustomImageSlider', () => {
  it('renders without crashing given no images', async () => {
    const {toJSON} = await render(<CustomImageSlider images={[]} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders an image for each valid entry and skips blanks', async () => {
    await render(
      <CustomImageSlider images={['a.jpg', '', '  ', 'b.jpg']} />,
    );
    const images = getAllByType('Image' as any);
    expect(images).toHaveLength(2);
  });

  it('renders one pagination dot per valid image, first dot active', async () => {
    const {getAllByText} = await render(
      <CustomImageSlider images={['a.jpg', 'b.jpg', 'c.jpg']} />,
    );
    const dots = getAllByText('•');
    expect(dots).toHaveLength(3);
    expect(dots[0].props.style).toEqual(styles.activeDot);
    expect(dots[1].props.style).toEqual(styles.dot);
    expect(dots[2].props.style).toEqual(styles.dot);
  });

  it('activates the dot matching the scrolled slide index', async () => {
    const {getAllByText} = await render(
      <CustomImageSlider images={['a.jpg', 'b.jpg', 'c.jpg']} />,
    );
    const scrollView = getByType('ScrollView' as any);
    await fireEvent.scroll(scrollView, {
      nativeEvent: {
        contentOffset: {x: 300},
        layoutMeasurement: {width: 150},
      },
    });
    const dots = getAllByText('•');
    expect(dots[2].props.style).toEqual(styles.activeDot);
    expect(dots[0].props.style).toEqual(styles.dot);
  });
});

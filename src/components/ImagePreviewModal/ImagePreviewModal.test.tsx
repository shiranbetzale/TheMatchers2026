import React from 'react';
import {Dimensions, ScrollView} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import ImagePreviewModal from './ImagePreviewModal';
import {styles} from './ImagePreviewModal.style';
import {getAllByType, getByType} from '../../testUtils/hostQueries';

const images = ['https://example.com/a.jpg', 'https://example.com/b.jpg'];
const {width} = Dimensions.get('window');

describe('ImagePreviewModal', () => {
  it('renders without crashing with minimal props', async () => {
    await render(
      <ImagePreviewModal images={[]} visible={false} onClose={() => {}} />,
    );
    expect(getAllByType('Modal')).toHaveLength(0);
  });

  it('renders one image slide per image', async () => {
    const {getAllByLabelText} = await render(
      <ImagePreviewModal images={images} visible onClose={() => {}} />,
    );
    expect(getAllByLabelText(/image \d of 2/)).toHaveLength(2);
  });

  it('does not show pagination dots for a single image', async () => {
    const {queryByText} = await render(
      <ImagePreviewModal images={[images[0]]} visible onClose={() => {}} />,
    );
    expect(queryByText('•')).toBeNull();
  });

  it('shows a pagination dot per image when there is more than one image', async () => {
    const {getAllByText} = await render(
      <ImagePreviewModal images={images} visible onClose={() => {}} />,
    );
    expect(getAllByText('•')).toHaveLength(2);
  });

  it('calls onClose when the close button is pressed', async () => {
    const onClose = jest.fn();
    const {getByLabelText} = await render(
      <ImagePreviewModal images={images} visible onClose={onClose} />,
    );
    await fireEvent.press(getByLabelText('close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('marks the active pagination dot based on scroll position', async () => {
    const {getAllByText} = await render(
      <ImagePreviewModal images={images} visible onClose={() => {}} />,
    );
    let dots = getAllByText('•');
    expect(dots[0].props.style).toBe(styles.activeDot);
    expect(dots[1].props.style).toBe(styles.dot);

    const scrollView = getByType(ScrollView);
    await fireEvent(scrollView, 'scroll', {
      nativeEvent: {contentOffset: {x: width}},
    });

    dots = getAllByText('•');
    expect(dots[0].props.style).toBe(styles.dot);
    expect(dots[1].props.style).toBe(styles.activeDot);
  });
});

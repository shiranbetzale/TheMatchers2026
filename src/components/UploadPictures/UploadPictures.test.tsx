import React from 'react';
import {Modal} from 'react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import UploadPictures from './UploadPictures';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {getAllByType} from '../../testUtils/hostQueries';

describe('UploadPictures', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
  });

  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(
      <UploadPictures images={[]} onChange={() => {}} />,
    );
    expect(getByText('noUploadedImages')).toBeTruthy();
  });

  it('renders the empty state when there are no images', async () => {
    const {getByText} = await render(
      <UploadPictures images={[]} onChange={() => {}} />,
    );
    expect(getByText('noUploadedImages')).toBeTruthy();
  });

  it('renders a tile per uploaded image', async () => {
    const {getByLabelText} = await render(
      <UploadPictures
        images={[{uri: 'file://one.jpg'}, {uri: 'file://two.jpg'}]}
        onChange={() => {}}
      />,
    );
    expect(getByLabelText('previewImage 1')).toBeTruthy();
    expect(getByLabelText('previewImage 2')).toBeTruthy();
  });

  it('adds a picked gallery image to the list', async () => {
    (launchImageLibrary as jest.Mock).mockResolvedValueOnce({
      assets: [{uri: 'file://new.jpg'}],
    });
    const onChange = jest.fn();
    const {getByText} = await render(
      <UploadPictures images={[]} onChange={onChange} />,
    );

    await fireEvent.press(getByText('fromGallery'));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange).toHaveBeenCalledWith([{uri: 'file://new.jpg'}]);
  });

  it('adds a captured camera image to the list', async () => {
    (launchCamera as jest.Mock).mockResolvedValueOnce({
      assets: [{uri: 'file://camera.jpg'}],
    });
    const onChange = jest.fn();
    const {getByText} = await render(
      <UploadPictures images={[]} onChange={onChange} />,
    );

    await fireEvent.press(getByText('camera'));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange).toHaveBeenCalledWith([{uri: 'file://camera.jpg'}]);
  });

  it('shows an error message when the picker reports one', async () => {
    (launchImageLibrary as jest.Mock).mockResolvedValueOnce({
      errorMessage: 'permission denied',
    });
    const {getByText} = await render(
      <UploadPictures images={[]} onChange={() => {}} />,
    );

    await fireEvent.press(getByText('fromGallery'));

    await waitFor(() => expect(getByText('permission denied')).toBeTruthy());
  });

  it('removes an image when the remove button is pressed', async () => {
    const onChange = jest.fn();
    const {getByLabelText} = await render(
      <UploadPictures
        images={[{uri: 'file://one.jpg'}, {uri: 'file://two.jpg'}]}
        onChange={onChange}
      />,
    );

    await fireEvent.press(getByLabelText('removeImage 1'));

    expect(onChange).toHaveBeenCalledWith([{uri: 'file://two.jpg'}]);
  });

  it('disables the action buttons once the max image limit is reached', async () => {
    const {getByTestId} = await render(
      <UploadPictures
        images={[{uri: 'file://one.jpg'}, {uri: 'file://two.jpg'}]}
        maxImages={2}
        onChange={() => {}}
      />,
    );

    expect(
      getByTestId('button-fromGallery').props.accessibilityState.disabled,
    ).toBe(true);
  });

  it('opens the preview modal when a tile is pressed', async () => {
    const {getByLabelText} = await render(
      <UploadPictures images={[{uri: 'file://one.jpg'}]} onChange={() => {}} />,
    );

    await fireEvent.press(getByLabelText('previewImage 1'));

    const modal = getAllByType(Modal).find(
      instance => instance.props.visible,
    );
    expect(modal).toBeTruthy();
  });
});

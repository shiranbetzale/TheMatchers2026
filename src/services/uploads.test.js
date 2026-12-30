jest.mock('./api', () => ({
  post: jest.fn(),
}));

import api from './api';
import {uploadProfileImages} from './uploads';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('uploadProfileImages', () => {
  test('returns an empty array when given a non-array input', async () => {
    await expect(uploadProfileImages(undefined)).resolves.toEqual([]);
  });

  test('passes already-remote URLs through without uploading', async () => {
    const result = await uploadProfileImages([
      'https://example.com/a.jpg',
      {uri: 'https://example.com/b.jpg'},
    ]);

    expect(result).toEqual(['https://example.com/a.jpg', 'https://example.com/b.jpg']);
    expect(api.post).not.toHaveBeenCalled();
  });

  test('uploads local images and merges the returned URLs with any remote ones', async () => {
    api.post.mockResolvedValue({data: {urls: ['https://storage.example.com/new.jpg']}});

    const result = await uploadProfileImages([
      'https://example.com/remote.jpg',
      {uri: 'file:///local/photo.jpg', fileName: 'photo.jpg', type: 'image/png'},
    ]);

    expect(api.post).toHaveBeenCalledWith(
      '/api/uploads/profile-images',
      expect.anything(),
      expect.objectContaining({headers: {'Content-Type': 'multipart/form-data'}}),
    );
    expect(result).toEqual([
      'https://example.com/remote.jpg',
      'https://storage.example.com/new.jpg',
    ]);
  });

  test('skips images with no usable uri', async () => {
    const result = await uploadProfileImages([{fileName: 'no-uri.jpg'}]);
    expect(result).toEqual([]);
    expect(api.post).not.toHaveBeenCalled();
  });

  test('keeps the input order when local and remote images are mixed', async () => {
    api.post.mockResolvedValue({data: {urls: ['https://storage.example.com/new.jpg']}});

    const result = await uploadProfileImages([
      {uri: 'file:///local/photo.jpg', fileName: 'photo.jpg', type: 'image/png'},
      'https://example.com/remote.jpg',
    ]);

    expect(result).toEqual([
      'https://storage.example.com/new.jpg',
      'https://example.com/remote.jpg',
    ]);
  });
});

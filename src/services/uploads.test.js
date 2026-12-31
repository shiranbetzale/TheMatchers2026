jest.mock('./api', () => ({
  post: jest.fn(),
}));

import api from './api';
import {getImageUploadErrorKey, uploadProfileImages} from './uploads';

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

describe('uploadProfileImages profile scope', () => {
  test('sends the profile id so the server can check access to that profile', async () => {
    api.post.mockResolvedValue({data: {urls: ['https://storage.example.com/new.jpg']}});

    await uploadProfileImages(
      [{uri: 'file:///local/photo.jpg', fileName: 'photo.jpg', type: 'image/jpeg'}],
      'profile 1/2',
    );

    expect(api.post).toHaveBeenCalledWith(
      '/api/uploads/profile-images?profileId=profile%201%2F2',
      expect.anything(),
      expect.anything(),
    );
  });

  test('uses the plain endpoint when no profile id is given', async () => {
    api.post.mockResolvedValue({data: {urls: ['https://storage.example.com/new.jpg']}});

    await uploadProfileImages([{uri: 'file:///local/photo.jpg', fileName: 'photo.jpg'}]);

    expect(api.post).toHaveBeenCalledWith(
      '/api/uploads/profile-images',
      expect.anything(),
      expect.anything(),
    );
  });
});

describe('getImageUploadErrorKey', () => {
  const failed = (status, error) => ({response: {status, data: {error}}});

  test('reports a connection problem when there is no response', () => {
    expect(getImageUploadErrorKey(new Error('Network Error'))).toBe('errorImageNetwork');
  });

  test('reports an expired session on 401', () => {
    expect(getImageUploadErrorKey(failed(401, undefined))).toBe('errorImageSessionExpired');
  });

  test.each([
    ['profile_forbidden', 'errorImageForbidden'],
    ['profile_not_found', 'profileNotFoundForUpdate'],
    ['file_too_large', 'errorImageTooLarge'],
    ['unsupported_file_type', 'errorImageUnsupportedType'],
    ['too_many_files', 'errorImageTooMany'],
    ['storage_not_configured', 'errorImageStorageNotConfigured'],
  ])('maps the %s server error', (serverError, expectedKey) => {
    expect(getImageUploadErrorKey(failed(400, serverError))).toBe(expectedKey);
  });

  test('falls back to the generic message for an unknown server failure', () => {
    expect(getImageUploadErrorKey(failed(500, 'upload_failed'))).toBe('errorImageUpload');
  });
});


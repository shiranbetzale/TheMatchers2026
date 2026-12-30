const {storagePathFromUrl} = require('./profileImages');

describe('storagePathFromUrl', () => {
  test('returns the decoded storage path of a Firebase download URL', () => {
    const url =
      'https://firebasestorage.googleapis.com/v0/b/bucket/o/profile-images%2Fuser-1%2F123.jpg?alt=media&token=abc';

    expect(storagePathFromUrl(url)).toBe('profile-images/user-1/123.jpg');
  });

  test('returns an empty string for values that are not storage URLs', () => {
    expect(storagePathFromUrl('https://example.com/photo.jpg')).toBe('');
    expect(storagePathFromUrl('')).toBe('');
    expect(storagePathFromUrl(undefined)).toBe('');
  });
});

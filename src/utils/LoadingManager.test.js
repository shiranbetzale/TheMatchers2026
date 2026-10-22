import {
  setLoadingHandlers,
  clearLoadingHandlers,
  showGlobalLoader,
  hideGlobalLoader,
} from './LoadingManager';

afterEach(() => {
  clearLoadingHandlers();
});

describe('LoadingManager', () => {
  test('calling show/hide before any handler is registered does not throw', () => {
    expect(() => showGlobalLoader()).not.toThrow();
    expect(() => hideGlobalLoader()).not.toThrow();
  });

  test('forwards show/hide calls to the registered handlers', () => {
    const show = jest.fn();
    const hide = jest.fn();
    setLoadingHandlers({show, hide});

    showGlobalLoader();
    expect(show).toHaveBeenCalledTimes(1);

    hideGlobalLoader();
    expect(hide).toHaveBeenCalledTimes(1);
  });

  test('clearLoadingHandlers detaches the previous handlers', () => {
    const show = jest.fn();
    const hide = jest.fn();
    setLoadingHandlers({show, hide});
    clearLoadingHandlers();

    showGlobalLoader();
    hideGlobalLoader();

    expect(show).not.toHaveBeenCalled();
    expect(hide).not.toHaveBeenCalled();
  });
});

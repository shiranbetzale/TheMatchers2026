import {
  setErrorMessageHandler,
  clearErrorMessageHandler,
  showGlobalError,
} from './MessageManager';

afterEach(() => {
  clearErrorMessageHandler();
});

describe('MessageManager', () => {
  test('calling showGlobalError before any handler is registered does not throw', () => {
    expect(() => showGlobalError('noInternetConnection')).not.toThrow();
  });

  test('forwards the message key to the registered handler', () => {
    const handler = jest.fn();
    setErrorMessageHandler(handler);

    showGlobalError('noInternetConnection');

    expect(handler).toHaveBeenCalledWith('noInternetConnection');
  });

  test('clearErrorMessageHandler detaches the previous handler', () => {
    const handler = jest.fn();
    setErrorMessageHandler(handler);
    clearErrorMessageHandler();

    showGlobalError('noInternetConnection');

    expect(handler).not.toHaveBeenCalled();
  });
});

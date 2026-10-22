describe('Colors', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('uses the iOS shadow style on iOS devices (default mock)', () => {
    const Colors = require('./Colors').default;

    expect(Colors.Shadow).toEqual({
      shadowColor: 'rgba(8, 24, 52, 0.12)',
      shadowOffset: {width: 0, height: 5},
      shadowOpacity: 1,
      shadowRadius: 14,
    });
  });

  test('uses the modern android shadow when system version is 9 or above', () => {
    jest.doMock('react-native-device-info', () => ({
      __esModule: true,
      default: {
        getSystemName: () => 'Android',
        getSystemVersion: () => '13',
      },
      getSystemName: () => 'Android',
      getSystemVersion: () => '13',
    }));

    const Colors = require('./Colors').default;

    expect(Colors.Shadow).toEqual({
      shadowColor: 'rgba(8, 24, 52, 0.16)',
      elevation: 7,
    });
  });

  test('uses the legacy android shadow when system version is below 9', () => {
    jest.doMock('react-native-device-info', () => ({
      __esModule: true,
      default: {
        getSystemName: () => 'Android',
        getSystemVersion: () => '4',
      },
      getSystemName: () => 'Android',
      getSystemVersion: () => '4',
    }));

    const Colors = require('./Colors').default;

    expect(Colors.Shadow).toEqual({
      shadowColor: '#0F2E63',
      elevation: 4,
    });
  });

  test('exposes the static color palette', () => {
    const Colors = require('./Colors').default;

    expect(Colors.white).toBe('#fff');
    expect(Colors.transparent).toBe('transparent');
    expect(Colors.danger).toBe('#B84A42');
  });
});

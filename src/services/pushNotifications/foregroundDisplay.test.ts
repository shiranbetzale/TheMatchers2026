import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee from '@notifee/react-native';
import {displayForegroundNotification} from './foregroundDisplay';

jest.mock('../../utils/i18n', () => ({getDeviceLanguage: () => 'en'}));

const data = {
  title: 'מזל טוב!',
  body: 'דוד ונועה התארסו!',
  titleEn: 'Congratulations!',
  bodyEn: 'דוד and נועה got engaged!',
  type: 'relationship_status',
  targetScreen: 'ArchiveScreen',
  profileId: 'profile-1',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.removeItem('appLanguage');
});

test.each(['he', 'en', 'device'])(
  'renders %s and retains navigation metadata',
  async language => {
    if (language !== 'device')
      await AsyncStorage.setItem('appLanguage', language);
    await displayForegroundNotification({fcmOptions: {}, data});
    expect(notifee.displayNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: language === 'he' ? data.title : data.titleEn,
        body: language === 'he' ? data.body : data.bodyEn,
        data: {
          type: data.type,
          targetScreen: data.targetScreen,
          profileId: data.profileId,
        },
      }),
    );
  },
);

test('legacy pushes still display their original title and body', async () => {
  await displayForegroundNotification({
    fcmOptions: {},
    data: {title: 'Title', body: 'Body'},
  });
  expect(notifee.displayNotification).toHaveBeenCalledWith(
    expect.objectContaining({title: 'Title', body: 'Body'}),
  );
});

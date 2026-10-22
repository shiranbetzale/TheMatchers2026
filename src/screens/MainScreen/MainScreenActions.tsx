import React from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {styles} from './MainScreen.style';

type MainScreenActionsProps = {
  isRTL: boolean;
};

const MainScreenActions = ({isRTL}: MainScreenActionsProps) => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();

  return (
    <WhiteCard customStyle={styles.actionsCard}>
      <View
        style={[styles.sectionHeader, isRTL ? styles.alignEnd : styles.alignStart]}>
        <CustomText text="moreActions" customStyle={styles.sectionTitle} />
      </View>

      <View style={[styles.shortButtons, isRTL ? styles.rowReverse : styles.row]}>
        <CustomButton
          variant="secondary"
          customStyle={styles.secondaryButton}
          customTextStyle={styles.secondaryButtonText}
          text="singleRegistration"
          onPress={() =>
            navigation.navigate('Wizard', {
              mode: 'create',
              resetToken: Date.now(),
            })
          }
        />

        <CustomButton
          variant="secondary"
          customStyle={styles.secondaryButton}
          customTextStyle={styles.secondaryButtonText}
          text="contact"
          onPress={() => navigation.navigate('ContactScreen')}
        />
      </View>
    </WhiteCard>
  );
};

export default MainScreenActions;

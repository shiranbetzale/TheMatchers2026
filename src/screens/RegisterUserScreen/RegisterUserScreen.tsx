import React from 'react';
import {View} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import HomeScreen from '../HomeScreen/HomeScreen';

import {styles} from './RegisterUserScreen.style';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {useRegisterUserForm} from './useRegisterUserForm';
import RegisterUserFormFields from './RegisterUserFormFields';

type NavigationProp = StackNavigationProp<
  RootStackParamList,
  'RegisterUserScreen'
>;

interface Props {
  navigation: NavigationProp;
}

const RegisterUserScreen = ({navigation}: Props) => {
  const {t} = useLanguage();

  const {
    fullName,
    setFullName,
    phone,
    setPhone,
    email,
    setEmail,
    password,
    setPassword,
    gender,
    setGender,
    isSubmitting,
    handleRegister,
  } = useRegisterUserForm(navigation);

  return (
    <HomeScreen>
      <View style={styles.container}>
        <CustomText text="registerUser" customStyle={styles.title} />
        <CustomText text="registerUserSubtitle" customStyle={styles.subtitle} />

        <WhiteCard customStyle={styles.card}>
          <RegisterUserFormFields
            t={t}
            fullName={fullName}
            setFullName={setFullName}
            phone={phone}
            setPhone={setPhone}
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            gender={gender}
            setGender={setGender}
          />

          <CustomButton
            text="registerUser"
            customStyle={styles.submitButton}
            customTextStyle={styles.submitButtonText}
            onPress={handleRegister}
            isDisabled={isSubmitting}
          />
        </WhiteCard>
      </View>
    </HomeScreen>
  );
};

export default RegisterUserScreen;

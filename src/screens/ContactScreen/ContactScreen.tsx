import React from 'react';
import {View} from 'react-native';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';

import {useLanguage} from '../../utils/LanguageProvider';

import HomeScreen from '../HomeScreen/HomeScreen';
import {styles} from './ContactScreen.style';
import {useContactForm} from './useContactForm';
import ContactFormFields from './ContactFormFields';

const ContactScreen = () => {
  const {t} = useLanguage();

  const {
    name,
    setName,
    email,
    setEmail,
    phone,
    setPhone,
    message,
    setMessage,
    isSubmitting,
    handleSubmit,
  } = useContactForm();

  return (
    <HomeScreen>
      <View style={styles.container}>
        <CustomText text="contactTitle" customStyle={styles.title} />

        <CustomText text="contactSubtitle" customStyle={styles.subtitle} />

        <WhiteCard customStyle={styles.card}>
          <ContactFormFields
            t={t}
            name={name}
            setName={setName}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            message={message}
            setMessage={setMessage}
          />

          <CustomButton
            text={isSubmitting ? 'sending' : 'send'}
            isDisabled={isSubmitting}
            onPress={handleSubmit}
          />
        </WhiteCard>
      </View>
    </HomeScreen>
  );
};

export default ContactScreen;

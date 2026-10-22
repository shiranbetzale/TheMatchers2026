import React from 'react';
import {View} from 'react-native';

import CustomInput from '../../components/CustomInput/CustomInput';
import {styles} from './ContactScreen.style';

type ContactFormFieldsProps = {
  t: (key: string) => string;
  name: string;
  setName: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  message: string;
  setMessage: (value: string) => void;
};

const ContactFormFields = ({
  t,
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  message,
  setMessage,
}: ContactFormFieldsProps) => (
  <View style={styles.fieldsContainer}>
    <View style={styles.field}>
      <CustomInput
        text={`* ${t('fullName')}`}
        placeholder="fullName"
        value={name}
        onChangeText={setName}
      />
    </View>

    <View style={styles.field}>
      <CustomInput
        text={`* ${t('email')}`}
        placeholder="email"
        keyboardType="email-address"
        inputMode="email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
    </View>

    <View style={styles.field}>
      <CustomInput
        text={`* ${t('phoneNumber')}`}
        placeholder="phoneNumber"
        keyboardType="phone-pad"
        inputMode="tel"
        onlyDigits
        maxLength={10}
        value={phone}
        onChangeText={setPhone}
      />
    </View>

    <View style={styles.field}>
      <CustomInput
        text={`* ${t('contactMessage')}`}
        placeholder="contactMessage"
        isMultiline
        value={message}
        onChangeText={setMessage}
      />
    </View>
  </View>
);

export default ContactFormFields;

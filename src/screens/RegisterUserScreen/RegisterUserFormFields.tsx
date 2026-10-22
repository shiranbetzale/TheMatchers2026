import React from 'react';
import {View} from 'react-native';

import CustomInput from '../../components/CustomInput/CustomInput';
import CustomRadioButton from '../../components/CustomRadioButton/CustomRadioButton';
import {styles} from './RegisterUserScreen.style';

type RegisterUserFormFieldsProps = {
  t: (key: string) => string;
  fullName: string;
  setFullName: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  gender: 'male' | 'female';
  setGender: (value: 'male' | 'female') => void;
};

const RegisterUserFormFields = ({
  t,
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
}: RegisterUserFormFieldsProps) => (
  <>
    <View style={styles.field}>
      <CustomInput
        text={`* ${t('fullName')}`}
        placeholder="fullName"
        value={fullName}
        onChangeText={setFullName}
      />
    </View>

    <View style={styles.field}>
      <CustomInput
        text={`* ${t('mobile')}`}
        placeholder="mobile"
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
        placeholder={`${t('password')} *`}
        secureTextEntry
        allowToggleSecure
        value={password}
        onChangeText={setPassword}
      />
    </View>

    <View style={[styles.field, styles.genderField]}>
      <CustomRadioButton
        text="gender"
        value={gender}
        radiosArray={[
          {id: 1, name: 'male', label: 'male'},
          {id: 2, name: 'female', label: 'female'},
        ]}
        onSelect={option => {
          if (option) setGender(option.name as 'male' | 'female');
        }}
      />
    </View>
  </>
);

export default RegisterUserFormFields;

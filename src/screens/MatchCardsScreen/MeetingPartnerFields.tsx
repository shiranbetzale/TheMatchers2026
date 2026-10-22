import React from 'react';
import {TextInput, View} from 'react-native';
import {BUTTON_ICON_SIZE} from '../../components/CustomButton/CustomButton';
import CustomSelect from '../../components/CustomSelect/CustomSelect';
import CustomText from '../../components/CustomText/CustomText';
import Colors from '../../utils/Colors';
import LocationSvg from '../../assets/images/location.svg';
import {Option} from '../../utils/FormFields.type';
import {styles} from './MatchCardsScreen.style';
import {SelectOptionWithValue} from './MatchCardsScreen.type';

type MeetingPartnerFieldsProps = {
  isRTL: boolean;
  t: (key: string) => string;
  meetingLocation: string;
  onChangeLocation: (value: string) => void;
  matchmakerOptions: SelectOptionWithValue[];
  selectedMatchmakerLabel: string;
  onSelectMatchmaker: (option?: Option) => void;
  partnerOptions: Option[];
  selectedPartnerLabel: string;
  onSelectPartner: (option?: Option) => void;
};

const MeetingPartnerFields = ({
  isRTL,
  t,
  meetingLocation,
  onChangeLocation,
  matchmakerOptions,
  selectedMatchmakerLabel,
  onSelectMatchmaker,
  partnerOptions,
  selectedPartnerLabel,
  onSelectPartner,
}: MeetingPartnerFieldsProps) => (
  <>
    <View style={styles.fieldGroup}>
      <CustomText
        text="meetingLocation"
        customStyle={[
          styles.fieldLabel,
          isRTL ? styles.textRight : styles.textLeft,
        ]}
      />
      <View
        style={[styles.meetingField, isRTL ? styles.rowReverse : styles.row]}>
        <View style={styles.meetingIconBox}>
          <LocationSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </View>
        <TextInput
          style={[
            styles.meetingInput,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
          placeholder={t('meetingLocation')}
          placeholderTextColor={Colors.placeholder}
          value={meetingLocation}
          onChangeText={onChangeLocation}
        />
      </View>
    </View>
    <View style={styles.selectFieldContainer}>
      <CustomSelect
        layout="column"
        presentation="inline"
        text="collaborationMatchmaker"
        value={selectedMatchmakerLabel}
        options={matchmakerOptions}
        onSelect={onSelectMatchmaker}
      />
    </View>
    <View style={styles.selectFieldContainer}>
      <CustomSelect
        layout="column"
        presentation="inline"
        text="partner"
        value={selectedPartnerLabel}
        options={partnerOptions}
        onSelect={onSelectPartner}
      />
    </View>
  </>
);

export default MeetingPartnerFields;

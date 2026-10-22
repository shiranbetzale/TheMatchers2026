import React from 'react';
import {Image, View} from 'react-native';
import CustomButton from '../CustomButton/CustomButton';
import AppIconImage from '../../../assets/app-icon/app-icon-1024.png';
import {styles} from './Wizard.style';

type RelationshipFloatingButtonProps = {
  isEditMode: boolean;
  canManage: boolean;
  shouldRestoreToAvailable: boolean;
  relationshipStatus: string;
  onPress: () => void;
};

const RelationshipFloatingButton = ({
  isEditMode,
  canManage,
  shouldRestoreToAvailable,
  relationshipStatus,
  onPress,
}: RelationshipFloatingButtonProps) => {
  if (!isEditMode || !canManage || shouldRestoreToAvailable) {
    return null;
  }

  return (
    <CustomButton
      unstyled
      activeOpacity={0.86}
      style={[
        styles.relationshipFloatingButton,
        relationshipStatus && styles.relationshipFloatingButtonActive,
      ]}
      onPress={onPress}>
      <Image
        accessible={false}
        source={AppIconImage}
        style={styles.relationshipFloatingImage}
      />
      {relationshipStatus ? (
        <View style={styles.relationshipFloatingDot} />
      ) : null}
    </CustomButton>
  );
};

export default RelationshipFloatingButton;

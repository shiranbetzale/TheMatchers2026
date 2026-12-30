import React from 'react';
import {View} from 'react-native';
import CustomButton from '../CustomButton/CustomButton';
import CustomModal from '../CustomModal/CustomModal';
import CloseIcon from '../CloseIcon/CloseIcon';
import CheckIcon from '../CheckIcon/CheckIcon';
import CustomText from '../CustomText/CustomText';
import Colors from '../../utils/Colors';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './Wizard.style';

const COMMITMENT_ITEMS = [
  'candidateCommitmentTruth',
  'candidateCommitmentObservance',
  'candidateCommitmentPayment',
];

type CommitmentGateModalProps = {
  isLeaving: boolean;
  onAccept: () => void;
  onDecline: () => void;
};

const CommitmentGateModal = ({
  isLeaving,
  onAccept,
  onDecline,
}: CommitmentGateModalProps) => {
  const {isRTL} = useLanguage();

  return (
    <View style={styles.commitmentGateScreen}>
      <CustomModal
        transparent
        visible
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => undefined}>
        <View style={styles.commitmentOverlay}>
          <View style={styles.commitmentModal}>
            <View
              style={[
                styles.commitmentHeader,
                isRTL ? styles.rowReverse : styles.row,
              ]}>
              <CustomText
                text="candidateCommitmentTitle"
                customStyle={[
                  styles.commitmentTitle,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
              <CustomButton
                variant="icon"
                style={styles.relationshipCloseButton}
                disabled={isLeaving}
                onPress={onDecline}>
                <CloseIcon />
              </CustomButton>
            </View>
            <CustomText
              text="candidateCommitmentIntro"
              customStyle={[
                styles.commitmentIntro,
                isRTL ? styles.textRight : styles.textLeft,
              ]}
            />

            <View style={styles.commitmentItems}>
              {COMMITMENT_ITEMS.map(item => (
                <View
                  key={item}
                  style={[
                    styles.commitmentItem,
                    isRTL ? styles.rowReverse : styles.row,
                  ]}>
                  <CheckIcon color={Colors.goldDark} size={20} />
                  <CustomText
                    text={item}
                    customStyle={[
                      styles.commitmentItemText,
                      isRTL ? styles.textRight : styles.textLeft,
                    ]}
                  />
                </View>
              ))}
            </View>

            <CustomButton
              variant="primary"
              style={styles.commitmentAcceptButton}
              onPress={onAccept}>
              <CustomText
                text="candidateCommitmentAccept"
                customStyle={styles.commitmentAcceptText}
              />
            </CustomButton>
            <CustomButton
              variant="secondary"
              style={styles.commitmentDeclineButton}
              disabled={isLeaving}
              onPress={onDecline}>
              <CustomText
                text="candidateCommitmentDecline"
                customStyle={styles.commitmentDeclineText}
              />
            </CustomButton>
          </View>
        </View>
      </CustomModal>
    </View>
  );
};

export default CommitmentGateModal;

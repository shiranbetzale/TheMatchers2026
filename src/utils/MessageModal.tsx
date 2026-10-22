import React from 'react';
import {View} from 'react-native';

import CustomButton from '../components/CustomButton/CustomButton';
import CustomText from '../components/CustomText/CustomText';
import CustomModal from '../components/CustomModal/CustomModal';
import CloseIcon from '../components/CloseIcon/CloseIcon';
import MoreInfoIcon from '../assets/images/moreInfo.svg';
import GeneralStyle from './GeneralStyle';
import {styles} from './MessageProvider.style';
import {TYPE_STYLES} from './MessageProvider.constants';
import {MessageOptions} from './MessageProvider.types';

type MessageModalProps = {
  messageOptions: MessageOptions;
  isRTL: boolean;
  t: (key: string) => string;
  onConfirm: () => void;
  onCancel: () => void;
  onClose: () => void;
};

const MessageModal = ({
  messageOptions,
  isRTL,
  t,
  onConfirm,
  onCancel,
  onClose,
}: MessageModalProps) => {
  const type = messageOptions.type ?? 'info';
  const typeStyles = TYPE_STYLES[type];
  const defaultTitle =
    type === 'success' ? 'success' : type === 'error' ? 'error' : 'notice';
  const hasConfirmAction = Boolean(messageOptions.onConfirm);

  return (
    <CustomModal transparent visible animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          accessible
          accessibilityLiveRegion="assertive"
          accessibilityRole="alert"
          style={[styles.card, {borderColor: typeStyles.accent}]}>
          <CustomButton
            unstyled
            accessibilityLabel={t('close')}
            style={[
              styles.headerCloseButton,
              isRTL ? styles.closeButtonRtl : styles.closeButtonLtr,
            ]}
            icon={<CloseIcon />}
            onPress={onClose}
          />

          <View style={styles.body}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: typeStyles.background,
                  borderColor: typeStyles.accent,
                },
                type === 'info' && styles.infoIconWrap,
              ]}>
              {type === 'info' ? (
                <MoreInfoIcon
                  width={GeneralStyle.size.badge}
                  height={GeneralStyle.size.badge}
                  fill={typeStyles.accent}
                />
              ) : (
                <CustomText
                  text={typeStyles.icon}
                  customStyle={[styles.iconText, {color: typeStyles.accent}]}
                />
              )}
            </View>

            <CustomText
              text={messageOptions.title || defaultTitle}
              customStyle={styles.title}
            />

            <CustomText text={messageOptions.message} customStyle={styles.message} />
          </View>

          {hasConfirmAction ? (
            <View
              style={[styles.actionsRow, isRTL ? styles.rowReverse : styles.row]}>
              <CustomButton
                variant="secondary"
                onPress={onCancel}
                text={messageOptions.cancelText || 'cancel'}
                customStyle={[styles.actionButton, styles.cancelButton]}
                customTextStyle={styles.cancelText}
              />

              <CustomButton
                variant={type === 'error' ? 'danger' : 'primary'}
                onPress={onConfirm}
                text={messageOptions.confirmText || 'confirm'}
                customStyle={[
                  styles.actionButton,
                  {backgroundColor: typeStyles.accent},
                ]}
                customTextStyle={styles.confirmText}
              />
            </View>
          ) : null}
        </View>
      </View>
    </CustomModal>
  );
};

export default MessageModal;

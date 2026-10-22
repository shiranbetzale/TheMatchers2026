import React, {ReactNode} from 'react';
import {View} from 'react-native';

import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import {styles} from './CardsToolbar.style';

export type CardsToolbarAction = {
  key: string;
  Icon: React.ComponentType<{width?: number; height?: number}>;
  isActive: boolean;
  hasBadge: boolean;
  onPress: () => void;
};

type CardsToolbarProps = {
  actions: CardsToolbarAction[];
  isRTL: boolean;
  children?: ReactNode;
};

const CardsToolbar = ({actions, isRTL, children}: CardsToolbarProps) => (
  <View style={styles.pinChildrenContainer}>
    <View
      style={[
        styles.actionsBar,
        isRTL ? styles.actionsBarRtl : styles.actionsBarLtr,
      ]}>
      {actions.map(action => (
        <CustomButton
          unstyled
          key={action.key}
          accessibilityLabel={action.key}
          style={[
            styles.actionButton,
            (action.isActive || action.hasBadge) && styles.actionButtonActive,
            isRTL ? styles.actionButtonRtl : styles.actionButtonLtr,
          ]}
          onPress={action.onPress}>
          <View style={styles.actionIconWrapper}>
            <action.Icon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
            {action.hasBadge ? <View style={styles.actionBadge} /> : null}
          </View>
          <CustomText
            text={action.key}
            customStyle={[
              styles.actionText,
              (action.isActive || action.hasBadge) && styles.actionTextActive,
            ]}
          />
        </CustomButton>
      ))}
    </View>
    {children}
  </View>
);

export default CardsToolbar;

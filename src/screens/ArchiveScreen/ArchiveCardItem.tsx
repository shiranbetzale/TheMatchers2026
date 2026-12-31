import React from 'react';
import {View} from 'react-native';

import MatchCard from '../../components/MatchCard/MatchCard';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import CustomText from '../../components/CustomText/CustomText';
import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import WhiteCard from '../../components/WhiteCard/WhiteCard';

import RestoreSvg from '../../assets/images/restore.svg';
import TrashSvg from '../../assets/images/trash.svg';

import {styles} from './ArchiveScreen.style';
import {getRelationshipStatusTextKey} from './ArchiveScreen.helpers';

type ArchiveCardItemProps = {
  card: MatchCardType;
  isRTL: boolean;
  t: (key: string) => string;
  sessionRole: 'user' | 'admin' | string;
  sessionUserId: string;
  onRestore: (card: MatchCardType) => void;
  onDelete: (card: MatchCardType) => void;
};

const ArchiveCardItem = ({
  card,
  isRTL,
  t,
  sessionRole,
  sessionUserId,
  onRestore,
  onDelete,
}: ArchiveCardItemProps) => {
  const {relationshipStatus} = card;
  const hasPartnerStatus =
    relationshipStatus === 'engaged' || relationshipStatus === 'married';
  const canManageCard =
    sessionRole === 'admin' ||
    (sessionRole === 'matchmaker' &&
      Boolean(sessionUserId) &&
      String(sessionUserId) === String(card.assignedMatchmaker || ''));

  return (
    <WhiteCard customStyle={styles.archiveCard}>
      <View
        style={[
          styles.relationshipBar,
          isRTL ? styles.relationshipBarRtl : styles.relationshipBarLtr,
        ]}>
        <CustomText
          text={card.partnerName ? `${card.name} + ${card.partnerName}` : card.name}
          customStyle={[
            styles.relationshipText,
            isRTL ? styles.textRtl : styles.textLtr,
          ]}
        />

        {card.pendingStatusUpdate && (
          <CustomText text="pendingStatusUpdate" customStyle={styles.relationshipBadge} />
        )}
        {hasPartnerStatus && (
          <View
            style={[
              styles.badgesRow,
              isRTL ? styles.badgesRowRtl : styles.badgesRowLtr,
            ]}>
            <CustomText
              text={card.partnerOutsideApp ? 'partnerOutsideApp' : 'matchedThroughApp'}
              customStyle={
                card.partnerOutsideApp ? styles.externalPartnerBadge : styles.appMatchBadge
              }
            />
            <CustomText
              text={getRelationshipStatusTextKey(relationshipStatus, card.gender)}
              customStyle={styles.relationshipBadge}
            />
          </View>
        )}
      </View>

      <MatchCard
        {...card}
        status={card.pendingStatusUpdate ? '' : card.status}
        isEmbedded
        isSlide={false}
        isShowMeetingInfo={false}
        isShowInfoButtons={false}
      />

      {canManageCard && (
        <View style={styles.archiveActions}>
          <CustomButton
            variant="secondary"
            text="restoreToActiveList"
            accessibilityLabel={t('restoreToActiveList')}
            customStyle={[
              styles.restoreButton,
              isRTL ? styles.restoreButtonRtl : styles.restoreButtonLtr,
            ]}
            customTextStyle={styles.restoreButtonText}
            icon={
              <RestoreSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
            }
            onPress={() => onRestore(card)}
          />
          {sessionRole === 'admin' && card.profileId ? (
            <CustomButton
              unstyled
              accessibilityLabel={t('deleteCandidate')}
              style={styles.deleteCandidateButton}
              onPress={() => onDelete(card)}>
              <TrashSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
            </CustomButton>
          ) : null}
        </View>
      )}
    </WhiteCard>
  );
};

export default ArchiveCardItem;

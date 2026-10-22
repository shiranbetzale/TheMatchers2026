import React from 'react';
import {FlatList, View} from 'react-native';
import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../../components/CustomButton/CustomButton';
import CustomText from '../../../components/CustomText/CustomText';
import {useLanguage} from '../../../utils/LanguageProvider';
import {styles} from '../AllCardsScreen.style';
import WhiteCard from '../../../components/WhiteCard/WhiteCard';
import MatchCard from '../../../components/MatchCard/MatchCard';
import {MatchCardType} from '../../../components/MatchCard/MatchCard.type';
import {FontsStyle} from '../../../utils/FontsStyle';
import TrashSvg from '../../../assets/images/trash.svg';
import {UserRole} from '../../../services/session';
import {CardsSummary} from './CardsSummary';
import {CardsLoadingState} from './CardsLoadingState';

type ContentProps = {
  cards: MatchCardType[];
  currentUserRole: UserRole;
  femaleCount: number;
  hasAnyCards: boolean;
  hasLoaded: boolean;
  isFiltered: boolean;
  isMenuOpen: boolean;
  maleCount: number;
  onCardPress: (card: MatchCardType) => void;
  onDelete: (card: MatchCardType) => void;
  onlyMine: boolean;
};

export const AllCardsContent = ({
  cards,
  currentUserRole,
  femaleCount,
  hasAnyCards,
  hasLoaded,
  isFiltered,
  isMenuOpen,
  maleCount,
  onCardPress,
  onDelete,
  onlyMine,
}: ContentProps) => {
  const {isRTL} = useLanguage();
  const emptyStateKey =
    isFiltered && hasAnyCards
      ? 'noCardsMatchFilter'
      : onlyMine
        ? 'noAssignedCards'
        : 'noCardsYet';

  const renderCard = ({item: card, index}: {item: MatchCardType; index: number}) => (
    <View
      key={card.profileId || card.phone || String(index)}
      style={styles.matchCardWrapper}>
      <CustomButton
        unstyled
        accessibilityLabel={card.name}
        onPress={() => onCardPress(card)}
        customStyle={styles.matchCard}>
        <MatchCard
          {...card}
          currentUserRole={currentUserRole}
          isSlide={false}
          isShowMeetingInfo={false}
        />
      </CustomButton>
      {currentUserRole === 'admin' && card.profileId ? (
        <CustomButton
          unstyled
          accessibilityLabel="deleteCandidate"
          style={styles.deleteCandidateButton}
          onPress={() => onDelete(card)}>
          <TrashSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
          <CustomText text="delete" customStyle={styles.deleteCandidateText} />
        </CustomButton>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <WhiteCard customStyle={styles.headerCard}>
        <View style={styles.headerTextBlock}>
          <CustomText
            accessibilityRole="header"
            text={onlyMine ? 'myCardsTitle' : 'allMatchmakersCardsTitle'}
            customStyle={[styles.title, isRTL ? styles.textRtl : styles.textLtr]}
          />
          <CustomText
            text={onlyMine ? 'myCardsSubtitle' : 'allMatchmakersCardsSubtitle'}
            customStyle={[
              styles.subtitle,
              isRTL ? styles.textRtl : styles.textLtr,
            ]}
          />
        </View>

        {!isMenuOpen && (
          <CardsSummary
            total={cards.length}
            maleCount={maleCount}
            femaleCount={femaleCount}
            isRTL={isRTL}
          />
        )}
      </WhiteCard>

      {!isMenuOpen ? (
        <>
          {!hasLoaded ? (
            <CardsLoadingState />
          ) : cards.length === 0 ? (
            <View style={styles.emptyStateCard}>
              <CustomText text={emptyStateKey} customStyle={FontsStyle.text} />
            </View>
          ) : (
            <FlatList
              data={cards}
              keyExtractor={(card, index) =>
                card.profileId || card.phone || String(index)
              }
              renderItem={renderCard}
              scrollEnabled={false}
              contentContainerStyle={styles.cardsList}
            />
          )}
        </>
      ) : null}
    </View>
  );
};

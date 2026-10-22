import React from 'react';
import {FlatList, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import StatsRow from '../../components/StatsRow/StatsRow';
import HomeScreen from '../HomeScreen/HomeScreen';

import {styles} from './ArchiveScreen.style';
import {useLanguage} from '../../utils/LanguageProvider';
import {useArchivedCards} from './useArchivedCards';
import {useArchiveFilters} from './useArchiveFilters';
import ArchiveActionsBar from './ArchiveActionsBar';
import ArchiveCardItem from './ArchiveCardItem';

const ArchiveScreen = () => {
  const {isRTL, t} = useLanguage();

  const {
    archivedCards,
    hasLoadedArchive,
    sessionRole,
    sessionUserId,
    fetchArchivedProfiles,
    restoreProfile,
    deleteCandidate,
  } = useArchivedCards();

  const {
    isShowFilter,
    isShowOrderBy,
    isFilterActive,
    isSortActive,
    filterValues,
    sortValue,
    matcherOptions,
    nameOptions,
    filteredAndSortedCards,
    engagedCount,
    marriedCount,
    toggleFilter,
    toggleOrderBy,
    closeMenus,
    applyFilter,
    resetFilter,
    applySort,
    resetSort,
    isMenuOpen,
  } = useArchiveFilters(archivedCards);

  useFocusEffect(
    React.useCallback(() => {
      closeMenus();
      fetchArchivedProfiles();
    }, [fetchArchivedProfiles]),
  );

  const shouldShowContent = !isMenuOpen;
  const listData =
    shouldShowContent && hasLoadedArchive ? filteredAndSortedCards : [];

  return (
    <HomeScreen
      disableScroll
      pinChildren={
        <ArchiveActionsBar
          isRTL={isRTL}
          isShowFilter={isShowFilter}
          isShowOrderBy={isShowOrderBy}
          isFilterActive={isFilterActive}
          isSortActive={isSortActive}
          toggleFilter={toggleFilter}
          toggleOrderBy={toggleOrderBy}
          filterValues={filterValues}
          nameOptions={nameOptions}
          matcherOptions={matcherOptions}
          applyFilter={applyFilter}
          resetFilter={resetFilter}
          sortValue={sortValue}
          applySort={applySort}
          resetSort={resetSort}
        />
      }>
      <View style={styles.container}>
        <FlatList
          data={listData}
          keyExtractor={(card, index) => card.profileId || `${card.name}_${index}`}
          renderItem={({item: card}) => (
            <ArchiveCardItem
              card={card}
              isRTL={isRTL}
              t={t}
              sessionRole={sessionRole}
              sessionUserId={sessionUserId}
              onRestore={restoreProfile}
              onDelete={deleteCandidate}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              <WhiteCard customStyle={styles.headerCard}>
                <View style={styles.headerTextBlock}>
                  <CustomText text="archive" customStyle={styles.title} />
                  <CustomText
                    text="archiveSubtitle"
                    customStyle={styles.subtitle}
                  />
                </View>

                {shouldShowContent && (
                  <StatsRow
                    isRTL={isRTL}
                    stats={[
                      {value: `${filteredAndSortedCards.length}`, label: 'archiveCards'},
                      {value: `${engagedCount}`, label: 'engagedStatus'},
                      {value: `${marriedCount}`, label: 'marriedStatus'},
                    ]}
                  />
                )}
              </WhiteCard>
            </>
          }
          ListEmptyComponent={
            shouldShowContent && hasLoadedArchive ? (
              <WhiteCard customStyle={styles.emptyCard}>
                <CustomText
                  text="archiveEmptyTitle"
                  customStyle={styles.emptyTitle}
                />
                <CustomText
                  text="archiveEmptyText"
                  customStyle={styles.emptyText}
                />
              </WhiteCard>
            ) : null
          }
        />
      </View>
    </HomeScreen>
  );
};

export default ArchiveScreen;

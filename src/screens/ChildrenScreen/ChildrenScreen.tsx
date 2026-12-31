import React, {useCallback} from 'react';
import {FlatList, Pressable, View} from 'react-native';
import {
  CommonActions,
  NavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomImage from '../../components/CustomImage/CustomImage';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import HomeScreen from '../HomeScreen/HomeScreen';
import {clearSession} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import SharedStyles from '../../utils/SharedStyles';
import {
  ChildItem,
  getCandidateImage,
  getChildStatusKey,
  sortChildren,
} from './ChildrenScreen.helpers';
import {useChildrenData} from './useChildrenData';
import {styles} from './ChildrenScreen.style';
import CandidatesHeader from './CandidatesHeader';

type CandidatesNavigation = NavigationProp<RootStackParamList>;

// Badge colors per status. Married candidates use the engaged colors too: both
// are closed cases, shown in the gold accent.
const getStatusBadgeStyle = (statusKey: string) => {
  switch (statusKey) {
    case 'childStatusEngaged':
    case 'childStatusMarried':
      return styles.statusBadgeEngaged;
    case 'childStatusArchived':
      return styles.statusBadgeArchived;
    default:
      return styles.statusBadgeActive;
  }
};

// Lists every candidate profile the signed-in account manages. The account may
// be a candidate, an account holder, a relative, a friend or another manager, so nothing
// here assumes a relationship. Each candidate is opened by its profile id.
const ChildrenScreen = () => {
  const {t, isRTL} = useLanguage();
  const navigation = useNavigation<CandidatesNavigation>();
  const {children, hasLoaded, hasError, fetchChildren} = useChildrenData();

  useFocusEffect(
    useCallback(() => {
      fetchChildren();
    }, [fetchChildren]),
  );

  const textAlignStyle = isRTL ? styles.textRtl : styles.textLtr;
  const rowStyle = isRTL ? SharedStyles.rowReverse : SharedStyles.row;

  const addCandidate = () => {
    navigation.navigate('Wizard', {
      mode: 'create',
      resetToken: Date.now(),
      fromChildrenList: true,
    });
  };

  const editCandidate = (item: ChildItem) => {
    navigation.navigate('Wizard', {
      mode: 'edit',
      profileId: item.card.profileId,
      card: item.card,
      fromChildrenList: true,
    });
  };

  const logout = async () => {
    await clearSession();
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'Login'}],
      }),
    );
  };

  const emptyTitle = hasError ? 'childrenLoadError' : 'childrenEmptyTitle';
  const emptyText = hasError ? '' : 'childrenEmpty';

  return (
    <HomeScreen
      disableScroll
      pinChildren={
        <CandidatesHeader onAddCandidate={addCandidate} onLogout={logout} />
      }>
      <View style={styles.container}>
        <FlatList
          data={hasLoaded ? sortChildren(children) : []}
          keyExtractor={item => item.card.profileId || ''}
          renderItem={({item}) => {
            return (
              <Pressable
                onPress={() => editCandidate(item)}
                accessibilityRole="button"
                accessibilityLabel={item.card.name}>
                <WhiteCard customStyle={styles.candidateCard}>
                  <View style={[styles.candidateRow, rowStyle]}>
                    <View style={styles.candidateImageWrap}>
                      <CustomImage
                        src={getCandidateImage(item)}
                        customImgStyle={styles.candidateImage}
                      />
                    </View>
                    <View
                      style={[
                        styles.candidateDetails,
                        isRTL ? styles.alignEnd : styles.alignStart,
                      ]}>
                      <CustomText
                        text={item.card.name || '—'}
                        customStyle={[styles.childName, textAlignStyle]}
                      />
                      <CustomText
                        text={getChildStatusKey(item)}
                        customStyle={[
                          styles.statusBadge,
                          getStatusBadgeStyle(getChildStatusKey(item)),
                          textAlignStyle,
                        ]}
                      />
                    </View>
                  </View>
                </WhiteCard>
              </Pressable>
            );
          }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <WhiteCard customStyle={styles.headerCard}>
              <CustomText
                text="myChildren"
                customStyle={[styles.title, textAlignStyle]}
              />
              <CustomText
                text="childrenSubtitle"
                customStyle={[styles.subtitle, textAlignStyle]}
              />
            </WhiteCard>
          }
          ListEmptyComponent={
            hasLoaded ? (
              <WhiteCard customStyle={styles.emptyCard}>
                <CustomText
                  text={emptyTitle}
                  customStyle={[styles.emptyTitle, textAlignStyle]}
                />
                {emptyText ? (
                  <CustomText
                    text={emptyText}
                    customStyle={[styles.emptyText, textAlignStyle]}
                  />
                ) : null}
                {hasError ? null : (
                  <CustomButton
                    variant="primary"
                    text="addCandidateButton"
                    accessibilityLabel={t('addCandidateButton')}
                    customStyle={styles.emptyButton}
                    onPress={addCandidate}
                  />
                )}
              </WhiteCard>
            ) : null
          }
        />
      </View>
    </HomeScreen>
  );
};

export default ChildrenScreen;

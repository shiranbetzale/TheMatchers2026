import React, {useState} from 'react';
import {View} from 'react-native';
import CustomImage from '../CustomImage/CustomImage';
import CustomText from '../CustomText/CustomText';
import ImagePreviewModal from '../ImagePreviewModal/ImagePreviewModal';
import {MatchCardType} from '../MatchCard/MatchCard.type';
import {styles} from './CurrentCard.style';
import SelectedCard from '../SelectedCard/SelectedCard';
import {useLanguage} from '../../utils/LanguageProvider';
import {getCardStatusText} from '../../utils/generalFunction';
import CustomButton from '../CustomButton/CustomButton';
import {buildProfileMessage} from './CurrentCard.helpers';
import {useCurrentCardActions} from './useCurrentCardActions';
import CurrentCardInfoButtons from './CurrentCardInfoButtons';

type CurrentCardProps = MatchCardType & {
  onMeetingPress?: () => void;
  isShowMeetingButton?: boolean;
  isShowInfoButtons?: boolean;
  isShowCardActions?: boolean;
};

const CurrentCard = (props: CurrentCardProps) => {
  const {t} = useLanguage();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const {
    city,
    name,
    age,
    images,
    height,
    status,
    gender,
    numOfChildren,
    meetingStatus,
    onMeetingPress,
    isShowMeetingButton,
    isShowInfoButtons = false,
    isShowCardActions = true,
    matcherName,
    matcherPhone,
    matcherMail,
    phone,
    assignedMatchmaker,
    currentUserRole,
    currentUserId,
    tribe,
    hashkafa,
    whatWorks,
    education,
    importantInfo,
    familyInfo,
    matchImportantInfo,
    hobbies,
    matchRangeAges,
  } = props;
  const statusInfo = getCardStatusText(status, numOfChildren, t, gender);
  const canSeeCandidatePhone =
    currentUserRole === 'admin' ||
    String(currentUserId || '') === String(assignedMatchmaker || '');

  const details = [
    {
      text: 'cardAge',
      info: age,
    },
    {
      text: 'cardHeight',
      info: height,
    },
    {
      text: 'cardStatus',
      info: statusInfo,
    },
    {
      text: 'cardCityShort',
      info: city || '',
    },
    ...(isShowMeetingButton
      ? [
          {
            text: 'cardMeetingStatus',
            info: meetingStatus === 'busy' ? 'busy' : 'available',
          },
        ]
      : []),
  ].filter(detail => detail.text !== 'cardStatus' || detail.info);

  const profileMessage = buildProfileMessage({
    name,
    age,
    height,
    tribe,
    statusInfo,
    city,
    hashkafa,
    gender,
    whatWorks,
    education,
    importantInfo,
    hobbies,
    matchRangeAges,
    familyInfo,
    matchImportantInfo,
    matcherName,
    matcherPhone,
    matcherMail,
  });

  const {
    handleShare,
    handleWhatsapp,
    handleSendEmail,
    handleMatcherCall,
    handleCandidateCall,
  } = useCurrentCardActions({name, profileMessage, matcherPhone, matcherMail, phone, t});

  return (
    <View style={[styles.container]}>
      <CustomText text={name} customStyle={styles.txt} />
      <CustomButton
        unstyled
        style={styles.imgContainer}
        onPress={() => setIsPreviewOpen(true)}>
        <CustomImage customImgStyle={styles.img} src={images?.[0]} />
      </CustomButton>
      <SelectedCard
        card={props}
        details={details}
        isShowActions={isShowCardActions}
        isShowMeetingButton={isShowMeetingButton}
        onMeetingPress={onMeetingPress}
      />
      {isShowInfoButtons && (
        <CurrentCardInfoButtons
          canSeeCandidatePhone={canSeeCandidatePhone}
          onMatcherCall={handleMatcherCall}
          onCandidateCall={handleCandidateCall}
          onWhatsapp={handleWhatsapp}
          onSendEmail={handleSendEmail}
          onShare={handleShare}
        />
      )}
      <ImagePreviewModal
        images={images}
        visible={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
    </View>
  );
};

export default CurrentCard;

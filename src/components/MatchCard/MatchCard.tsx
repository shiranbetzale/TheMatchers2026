import React, {useMemo, useState} from 'react';
import ImagePreviewModal from '../ImagePreviewModal/ImagePreviewModal';
import WhiteCard from '../WhiteCard/WhiteCard';
import {styles} from './MatchCard.style';
import {MatchCardType} from './MatchCard.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {getCardStatusText} from '../../utils/generalFunction';
import {getCardImages, getMeetingStatusText} from './MatchCard.helpers';
import {useProfileMessage} from './useProfileMessage';
import {useMatchCardActions} from './useMatchCardActions';
import MatchCardDetails, {MatchCardDetailItem} from './MatchCardDetails';
import MatchCardActions from './MatchCardActions';

const MatchCard = (props: MatchCardType) => {
  const {isRTL, t} = useLanguage();

  const {
    city,
    isShowMoreInfo = false,
    matcherPhone,
    matcherMail,
    matcherName,
    phone,
    isImagePreviewEnabled = false,
    isEmbedded = false,
    isShowMeetingInfo = false,
    isShowInfoButtons = false,
    name,
    age,
    height,
    images,
    status,
    gender,
    numOfChildren = 0,
    met = false,
    offered = false,
    meetingStatus,
    currentUserRole,
    currentUserId,
    assignedMatchmaker,
    pairedCard,
    onOfferSent,
    profileId,
  } = props;

  const [shareWithoutImages, setShareWithoutImages] = useState(false);
  const displayImages = useMemo(() => {
    return getCardImages(props);
  }, [gender, images]);

  const statusPillText = getCardStatusText(status, numOfChildren, t, gender);

  const isCardMatchmaker =
    currentUserRole === 'admin' ||
    (Boolean(assignedMatchmaker) &&
      String(currentUserId) === String(assignedMatchmaker));

  const canSeeCandidatePhone = isCardMatchmaker;

  const details: MatchCardDetailItem[] = useMemo(
    () => [
      {text: 'cardAge', info: `${age || ''}`, isShow: true},
      {text: 'cardHeight', info: `${height || ''}`, isShow: true},
      {text: 'cardCity', info: city || '', isShow: true},
      {
        text: 'cardMatchmaker',
        info: matcherName || matcherPhone || '',
        isShow: true,
      },
      {
        text: 'cardWorldview',
        info: props.hashkafa || 'cardHaredi',
        isShow: isShowMoreInfo,
      },
      {text: 'cardMet', info: met ? 'yes' : 'no', isShow: isShowMeetingInfo},
      {
        text: 'cardOffered',
        info: offered ? 'yes' : 'no',
        isShow: isShowMeetingInfo,
      },
      {
        text: 'cardMeetingStatus',
        info: getMeetingStatusText(meetingStatus, gender),
        isShow: isShowMeetingInfo,
      },
    ],
    [
      age,
      height,
      city,
      matcherName,
      matcherPhone,
      props.hashkafa,
      isShowMoreInfo,
      met,
      offered,
      meetingStatus,
      gender,
      isShowMeetingInfo,
    ],
  );

  const profileMessage = useProfileMessage({
    card: props,
    pairedCard,
    shareWithoutImages,
  });

  const {
    previewImage,
    setPreviewImage,
    handleCandidateCall,
    handleMatcherCall,
    handleShare,
    handleWhatsapp,
    handleSendEmail,
    openImagePreview,
  } = useMatchCardActions({
    name,
    phone,
    matcherPhone,
    matcherMail,
    profileId,
    pairedCard,
    onOfferSent,
    profileMessage,
    displayImages,
    isImagePreviewEnabled,
  });

  return (
    <WhiteCard
      customStyle={[styles.container, isEmbedded && styles.embeddedContainer]}>
      <MatchCardDetails
        isRTL={isRTL}
        name={name}
        statusPillText={statusPillText}
        details={details}
        isImagePreviewEnabled={isImagePreviewEnabled}
        displayImage={
          displayImages[props.mainImageIndex ?? 0] || displayImages[0]
        }
        onOpenImagePreview={openImagePreview}
      />

      {isShowInfoButtons && (
        <MatchCardActions
          isRTL={isRTL}
          shareWithoutImages={shareWithoutImages}
          onChangeShareWithoutImages={setShareWithoutImages}
          canSeeCandidatePhone={canSeeCandidatePhone}
          onMatcherCall={handleMatcherCall}
          onCandidateCall={handleCandidateCall}
          onWhatsapp={handleWhatsapp}
          onSendEmail={handleSendEmail}
          onShare={handleShare}
        />
      )}

      <ImagePreviewModal
        images={displayImages}
        visible={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
      />
    </WhiteCard>
  );
};

export default MatchCard;

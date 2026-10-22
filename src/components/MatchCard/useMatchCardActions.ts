import {useState} from 'react';
import {Linking, Share} from 'react-native';
import {useLanguage} from '../../utils/LanguageProvider';

type UseMatchCardActionsArgs = {
  name?: string;
  phone?: string;
  matcherPhone?: string;
  matcherMail?: string;
  profileId?: string;
  pairedCard?: unknown;
  onOfferSent?: (profileId: string) => void | Promise<void>;
  profileMessage: string;
  displayImages: string[];
  isImagePreviewEnabled: boolean;
};

export const useMatchCardActions = ({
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
}: UseMatchCardActionsArgs) => {
  const {t} = useLanguage();
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const openURL = async (url: string) => {
    try {
      const canOpen = await Linking.canOpenURL(url);

      if (canOpen) {
        await Linking.openURL(url);
        return true;
      }
    } catch (error) {
      console.warn('Unable to open URL:', url, error);
    }

    return false;
  };

  const markOfferSent = () => {
    const cleanProfileId = String(profileId || '').trim();

    if (!pairedCard || !cleanProfileId || !onOfferSent) {
      return;
    }

    Promise.resolve(onOfferSent(cleanProfileId)).catch(error => {
      console.warn('Failed to mark match as offered', error);
    });
  };

  const handleCandidateCall = () => {
    if (phone) {
      openURL(`tel:${phone}`);
    }
  };

  const handleMatcherCall = () => {
    if (matcherPhone) {
      openURL(`tel:${matcherPhone}`);
    }
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        title: name,
        message: profileMessage,
      });

      if (result.action === Share.sharedAction) {
        markOfferSent();
      }
    } catch (error) {
      console.warn('Share failed', error);
    }
  };

  const handleWhatsapp = async () => {
    const opened = await openURL(
      `whatsapp://send?text=${encodeURIComponent(profileMessage)}`,
    );

    if (opened) {
      markOfferSent();
      return;
    }

    handleShare();
  };

  const handleSendEmail = async () => {
    const recipient = String(matcherMail || '').trim();
    const subject = encodeURIComponent(`${t('candidateDetails')}: ${name}`);
    const body = encodeURIComponent(profileMessage);
    const opened = await openURL(
      `mailto:${recipient}?subject=${subject}&body=${body}`,
    );

    if (opened) {
      markOfferSent();
      return;
    }

    handleShare();
  };

  const openImagePreview = () => {
    if (isImagePreviewEnabled && displayImages?.[0]) {
      setPreviewImage(displayImages[0]);
    }
  };

  return {
    previewImage,
    setPreviewImage,
    handleCandidateCall,
    handleMatcherCall,
    handleShare,
    handleWhatsapp,
    handleSendEmail,
    openImagePreview,
  };
};

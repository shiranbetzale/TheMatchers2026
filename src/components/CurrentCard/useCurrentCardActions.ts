import {Linking, Share} from 'react-native';

type UseCurrentCardActionsArgs = {
  name?: string;
  profileMessage: string;
  matcherPhone?: string;
  matcherMail?: string;
  phone?: string;
  t: (key: string) => string;
};

export const useCurrentCardActions = ({
  name,
  profileMessage,
  matcherPhone,
  matcherMail,
  phone,
  t,
}: UseCurrentCardActionsArgs) => {
  const handleShare = async () => {
    try {
      await Share.share({title: name, message: profileMessage});
    } catch (error) {
      console.warn('Share failed', error);
    }
  };

  const handleWhatsapp = () => {
    Linking.openURL(
      `whatsapp://send?text=${encodeURIComponent(profileMessage)}`,
    ).catch(handleShare);
  };

  const handleSendEmail = () => {
    const recipient = String(matcherMail || '').trim();
    const subject = encodeURIComponent(`${t('candidateDetails')}: ${name}`);
    const body = encodeURIComponent(profileMessage);

    Linking.openURL(
      `mailto:${recipient}?subject=${subject}&body=${body}`,
    ).catch(handleShare);
  };

  const handleMatcherCall = () => {
    if (matcherPhone) {
      Linking.openURL(`tel:${matcherPhone}`).catch(error => {
        console.warn('Unable to call matchmaker', error);
      });
    }
  };

  const handleCandidateCall = () => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(error => {
        console.warn('Unable to call candidate', error);
      });
    }
  };

  return {
    handleShare,
    handleWhatsapp,
    handleSendEmail,
    handleMatcherCall,
    handleCandidateCall,
  };
};

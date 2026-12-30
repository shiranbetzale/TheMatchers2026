import {useMemo} from 'react';
import {useLanguage} from '../../utils/LanguageProvider';
import {formatProfileOptionValue} from '../../utils/shareFormatting';
import {getCardStatusText} from '../../utils/generalFunction';
import {MatchCardType} from './MatchCard.type';
import {cleanLine, formatMoney, getCardImages, isShareableImageUri} from './MatchCard.helpers';

const buildShareSection = (
  title: string,
  card: MatchCardType,
  t: (key: string) => string,
  includeImages = true,
) => {
  const cardImages = getCardImages(card);
  const chosenImage =
    card.mainImageIndex !== undefined ? cardImages[card.mainImageIndex] : undefined;
  const imagesToShare = chosenImage ? [chosenImage] : cardImages;
  const shareableImages = imagesToShare.filter(isShareableImageUri);
  const cardStatus = getCardStatusText(
    card.status,
    card.numOfChildren || 0,
    t,
    card.gender,
  );

  return [
    title,
    cleanLine('😊 שם', card.name),
    cleanLine('🎂 גיל', card.age),
    cleanLine('🌱 גובה', card.height),
    cleanLine('👳 עדה', card.tribe),
    cleanLine('🎗️ מצב משפחתי', cardStatus),
    cleanLine('🏡 אזור מגורים', card.city),
    cleanLine(
      '🙏 רמה דתית',
      formatProfileOptionValue('hashkafa', card.hashkafa, card.gender),
    ),
    cleanLine(
      '🔧 מה עושה כרגע בחיים',
      formatProfileOptionValue('whatWorks', card.whatWorks, card.gender),
    ),
    cleanLine(
      '📖 לימודים',
      formatProfileOptionValue('education', card.education, card.gender),
    ),
    card.importantInfo ? `🎭 קצת עלי:\n${card.importantInfo}` : '',
    card.hobbies ? `🏓 תחביבים:\n${card.hobbies}` : '',
    card.matchRangeAges
      ? `⛔ עד איזה גיל מתפשר/ת:\n${card.matchRangeAges}`
      : '',
    cleanLine('💰 כמה ההורים עוזרים', formatMoney(card.helpWithMoney)),
    card.helpWithMoneyDetails
      ? `🤝 במה עוד ההורים עוזרים:\n${card.helpWithMoneyDetails}`
      : '',
    card.familyInfo ? `👪 משפחה:\n${card.familyInfo}` : '',
    card.matchImportantInfo
      ? `💍 מי אני מחפש/ת:\n${card.matchImportantInfo}`
      : '',
    includeImages
      ? shareableImages.length
        ? `🖼️ תמונות:\n${shareableImages.join('\n')}`
        : cardImages.length
          ? '🖼️ תמונות קיימות בכרטיס, אבל אינן קישור ציבורי. צריך לשלוח אותן בנפרד.'
          : ''
      : '',
  ].filter(Boolean);
};

type UseProfileMessageArgs = {
  card: MatchCardType;
  pairedCard?: MatchCardType;
  shareWithoutImages: boolean;
};

export const useProfileMessage = ({
  card,
  pairedCard,
  shareWithoutImages,
}: UseProfileMessageArgs) => {
  const {t} = useLanguage();
  const {matcherMail, matcherName, matcherPhone} = card;

  return useMemo(() => {
    const matchCard = card;
    const candidateCard = pairedCard;

    return [
      'בס"ד',
      '',
      candidateCard ? '💌 הצעת התאמה 💌' : '💌 כרטיס שידוכים 💌',
      '',
      ...(candidateCard
        ? [
            ...buildShareSection(
              '*👤 המשודך/ת*',
              candidateCard,
              t,
              !shareWithoutImages,
            ),
            '',
            '──────────',
            '',
            ...buildShareSection(
              '*✨ ההתאמה המוצעת*',
              matchCard,
              t,
              !shareWithoutImages,
            ),
          ]
        : buildShareSection('', matchCard, t, !shareWithoutImages)),
      '',
      '📞 לפרטים נוספים:',
      cleanLine('👩‍💼 שדכנית', matcherName),
      cleanLine('📱 נייד שדכנית', matcherPhone),
      matcherMail ? cleanLine('✉️ מייל', matcherMail) : '',
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }, [
    card,
    matcherMail,
    matcherName,
    matcherPhone,
    pairedCard,
    shareWithoutImages,
    t,
  ]);
};

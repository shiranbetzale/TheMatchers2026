import {formatProfileOptionValue} from '../../utils/shareFormatting';

export const cleanLine = (label: string, value?: string | number) => {
  const cleanValue = String(value || '').trim();
  return cleanValue ? `${label}: ${cleanValue}` : '';
};

type ProfileMessageFields = {
  name?: string;
  age?: string | number;
  height?: string | number;
  tribe?: string;
  statusInfo?: string;
  city?: string;
  hashkafa?: string;
  gender?: string;
  whatWorks?: string;
  education?: string;
  importantInfo?: string;
  hobbies?: string;
  matchRangeAges?: string;
  familyInfo?: string;
  matchImportantInfo?: string;
  matcherName?: string;
  matcherPhone?: string;
  matcherMail?: string;
};

export const buildProfileMessage = ({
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
}: ProfileMessageFields) =>
  [
    'בס"ד',
    '',
    '💌 כרטיס שידוכים 💌',
    '',
    cleanLine('😊 שם', name),
    cleanLine('🎂 גיל', age),
    cleanLine('🌱 גובה', height),
    cleanLine('👳 עדה', tribe),
    cleanLine('🎗️ מצב משפחתי', statusInfo),
    cleanLine('🏡 אזור מגורים', city),
    cleanLine('🙏 רמה דתית', formatProfileOptionValue('hashkafa', hashkafa, gender)),
    cleanLine(
      '🔧 מה עושה כרגע בחיים',
      formatProfileOptionValue('whatWorks', whatWorks, gender),
    ),
    cleanLine('📖 לימודים', formatProfileOptionValue('education', education, gender)),
    importantInfo ? `🎭 מי אני / תכונות אופי:\n${importantInfo}` : '',
    hobbies ? `🏓 תחביבים:\n${hobbies}` : '',
    matchRangeAges ? `⛔ עד איזה גיל מתפשר/ת:\n${matchRangeAges}` : '',
    familyInfo ? `👪 משפחה:\n${familyInfo}` : '',
    matchImportantInfo ? `💍 מה אני מחפש/ת:\n${matchImportantInfo}` : '',
    '',
    '📞 לפרטים נוספים:',
    cleanLine('שדכנית', matcherName),
    cleanLine('נייד שדכנית', matcherPhone),
    matcherMail ? cleanLine('מייל', matcherMail) : '',
  ]
    .filter(Boolean)
    .join('\n');

// Generated from docs/terms/index.html and docs/privacy/index.html.
// Keep in sync with those pages when the legal text changes.

export type LegalBlock =
  | {type: 'heading'; text: string}
  | {type: 'paragraph'; text: string; contact?: boolean}
  | {type: 'list'; items: string[]};

export type LegalDocument = {
  title: string;
  meta: string;
  blocks: LegalBlock[];
};

export type LegalDocKey = 'terms' | 'privacy';

export const LEGAL_CONTENT: Record<
  LegalDocKey,
  Record<'he' | 'en', LegalDocument>
> = {
  terms: {
    he: {
      title: 'תנאי שימוש – The Matchers',
      meta: 'עדכון אחרון: 30 בדצמבר 2026',
      blocks: [
        {
          type: 'paragraph',
          text: 'ברוכים הבאים ל-The Matchers ("האפליקציה" או "השירות"). השימוש באפליקציה מהווה הסכמה לתנאי שימוש אלה. אם אינכם מסכימים לתנאים, אנא אל תשתמשו באפליקציה.',
          contact: false,
        },
        {
          type: 'heading',
          text: '1. תיאור השירות',
        },
        {
          type: 'paragraph',
          text: 'האפליקציה מספקת כלי ניהול לשידוכים: יצירה וניהול של כרטיסי שידוכים, הצעות והתאמות בין מועמדים, תיאום פגישות ומעקב אחר סטטוס ההתקדמות. השירות מיועד לשימוש של שדכנים מורשים ומנהלי המערכת, וכן למועמדים שהוזמנו להשתתף בתהליך באמצעות השדכן.',
          contact: false,
        },
        {
          type: 'heading',
          text: '2. הרשמה וחשבון משתמש',
        },
        {
          type: 'list',
          items: [
            'הגישה לאפליקציה מותרת רק למשתמשים שנוספו למערכת על ידי מנהל מורשה או שדכן.',
            'האימות נעשה באמצעות מספר טלפון, קוד חד-פעמי או פרטי התחברות שניתנו למשתמש.',
            'אתם אחראים לשמירה על סודיות פרטי ההתחברות ולכל פעולה שתבוצע דרך החשבון שלכם.',
            'עליכם להודיע מיד למנהל המערכת אם נודע לכם על שימוש לא מורשה בחשבונכם.',
          ],
        },
        {
          type: 'heading',
          text: '3. שימוש מותר ואיסורים',
        },
        {
          type: 'paragraph',
          text: 'מתחייבים לא לעשות באפליקציה שימוש:',
          contact: false,
        },
        {
          type: 'list',
          items: [
            'שאינו חוקי, או הפוגע בזכויות של אחרים, לרבות פרטיותם וכבודם.',
            'למסירת מידע כוזב, מטעה או מידע שאין לכם הרשאה למסור.',
            'לניסיון לגשת לנתונים, חשבונות או מערכות שאינם מיועדים לכם, או לפגוע בתפקוד השירות.',
            'להעתקה, הפצה או מכירה של מידע מהמערכת שלא למטרות השידוך המאושרות.',
            'להעלאת תוכן פוגעני, מטריד, מפלה או בלתי חוקי.',
          ],
        },
        {
          type: 'heading',
          text: '4. תוכן ומידע אישי',
        },
        {
          type: 'paragraph',
          text: 'המידע והתמונות שמועלים לאפליקציה נמסרים על ידי המשתמשים או השדכנים, ואתם אחראים לכך שיש לכם הסכמה ו/או הרשאה חוקית להעלות אותם. בנוגע לאופן איסוף, שימוש ושמירה של מידע אישי, יש לעיין ב מדיניות הפרטיות.',
          contact: false,
        },
        {
          type: 'heading',
          text: '5. קניין רוחני',
        },
        {
          type: 'paragraph',
          text: 'האפליקציה, עיצובה, קוד התוכנה, הלוגו והתכנים שאינם מסופקים על ידי משתמשים שייכים ל-The Matchers או לבעלי הרישיון שלה. אין להעתיק, לשנות או להפיץ חלקים מהשירות ללא אישור מראש ובכתב.',
          contact: false,
        },
        {
          type: 'heading',
          text: '6. זמינות השירות',
        },
        {
          type: 'paragraph',
          text: 'אנו עושים מאמצים לספק שירות רציף ותקין, אך לא ניתן להבטיח זמינות ללא הפרעות. השירות עשוי להיות מושבת באופן זמני לצורך תחזוקה, עדכונים או תקלות, וייתכן שחלק מהפונקציות ישתנו מעת לעת.',
          contact: false,
        },
        {
          type: 'heading',
          text: '7. הגבלת אחריות, שיפוי ויישוב מחלוקות',
        },
        {
          type: 'paragraph',
          text: 'השירות מסופק "כמות שהוא" (AS IS). האפליקציה מהווה כלי עזר בלבד, ואין לראות בה תחליף לשיקול דעת אישי או מקצועי. בשים לב לכך, ובמידה המרבית המותרת על פי הדין:',
          contact: false,
        },
        {
          type: 'list',
          items: [
            'The Matchers, מפעיליה, מפתחיה ושותפיה לא יישאו באחריות לנזקים עקיפים, מקריים, תוצאתיים או לפיצויים עונשיים, לאובדן רווחים, הזדמנויות, מוניטין או מידע, ולכל נזק הנובע מהחלטה שהתקבלה על בסיס מידע באפליקציה או מהתנהגות משתמש אחר.',
            'סך כל אחריות של The Matchers בכל עניין הנובע מהשירות לא יעלה על סך של 1,000 ש"ח, או על הסכום ששולם על ידי המשתמש לשירות בששת החודשים שקדמו לעילה, לפי הגבוה מביניהם.',
            'המשתמש מתחייב לשפות את The Matchers, מפעיליה ומפתחיה בגין כל תביעה, דרישה או הוצאה (לרבות שכר טרחת עורך דין) הנובעות מהפרת תנאים אלה, מהתוכן או המידע שהעלה, או משימוש לרעה בשירות.',
            'לפני הגשת תביעה, הצדדים יפנו זה לזה בכתב וינסו לגשר על המחלוקת במשך 30 ימים.',
          ],
        },
        {
          type: 'paragraph',
          text: 'אין בסעיף זה כדי לגרוע מזכויות שאינן ניתנות להתנייה על פי הדין, לרבות זכויות צרכן לפי חוק הגנת הצרכן, ואחריות בגין מוות, פגיעה גופנית או מעשה או מחדל בזדון או ברשלנות רבתי.',
          contact: false,
        },
        {
          type: 'heading',
          text: '8. השעיה וסיום',
        },
        {
          type: 'paragraph',
          text: 'אנו רשאים להשעות או לסגור חשבון שהופר בו תנאי שימוש אלה, או במקרה של שימוש לרעה או חשש לאבטחה. משתמש רשאי לבקש את סגירת החשבון או מחיקתו בכל עת, באמצעות פנייה לכתובת הדוא״ל המופיעה בתחתית המסמך.',
          contact: false,
        },
        {
          type: 'heading',
          text: '9. שינויים בתנאים',
        },
        {
          type: 'paragraph',
          text: 'אנו רשאים לעדכן תנאי שימוש אלה מעת לעת. מועד העדכון האחרון יופיע בראש הדף. המשך השימוש באפליקציה לאחר עדכון מהווה הסכמה לתנאים המעודכנים, בכפוף לדין.',
          contact: false,
        },
        {
          type: 'heading',
          text: '10. דין חל וסמכות שיפוט',
        },
        {
          type: 'paragraph',
          text: 'תנאי שימוש אלה כפופים לדין מדינת ישראל. סמכות השיפוט הייחודית לכל מחלוקת הנובעת מהשימוש בשירות שמורה לבתי המשפט המוסמכים במחוז תל אביב, בכפוף לדין.',
          contact: false,
        },
        {
          type: 'heading',
          text: '11. התראות (Push)',
        },
        {
          type: 'paragraph',
          text: 'האפליקציה עשויה לשלוח התראות (Push) על שידוכים, פגישות, הודעות ועדכוני מערכת. קבלת התראות היא אופציונלית: ניתן לסמן הסכמה בעת ההתחברות, אך אין חובה לעשות זאת. ניתן להשתמש באפליקציה גם אם לא סימנתם הסכמה, או אם דחיתם את הרשאת ההתראות בהגדרות המכשיר. ללא התראות, עדכונים עשויים להגיע באיחור או לא להגיע כלל. ניתן לשנות את הרשאות ההתראות בהגדרות המכשיר בכל עת.',
          contact: false,
        },
        {
          type: 'heading',
          text: '12. דמי שידוך',
        },
        {
          type: 'paragraph',
          text: 'כל הסכמה על דמי שידוך, לרבות גובהם, מועדי תשלומם ואופן התשלום, נעשית אך ורק בין השדכן למשודך. The Matchers אינה צד להסכמה זו ואינה אחראית לה, לתנאיה, לביצועה או לכל מחלוקת הנוגעת אליה.',
          contact: false,
        },
        {
          type: 'heading',
          text: '13. יצירת קשר',
        },
        {
          type: 'paragraph',
          text: 'לשאלות או פניות בנוגע לתנאי השימוש ניתן לפנות בדוא״ל: shiranmatch@gmail.com',
          contact: true,
        },
      ],
    },
    en: {
      title: 'Terms of Use – The Matchers',
      meta: 'Last updated: December 30, 2026',
      blocks: [
        {
          type: 'paragraph',
          text: 'Welcome to The Matchers (the "Application" or the "Service"). By using the Application you agree to these Terms of Use. If you do not agree to these terms, please do not use the Application.',
          contact: false,
        },
        {
          type: 'heading',
          text: '1. Description of the Service',
        },
        {
          type: 'paragraph',
          text: 'The Application provides matchmaking management tools: creating and managing matchmaking cards, suggesting and tracking matches between candidates, scheduling meetings, and following the progress of each card. The Service is intended for authorized matchmakers and administrators, and for candidates invited to take part in the process by their matchmaker.',
          contact: false,
        },
        {
          type: 'heading',
          text: '2. Registration and User Account',
        },
        {
          type: 'list',
          items: [
            'Access is permitted only to users added to the system by an authorized administrator or matchmaker.',
            'Authentication is performed with a phone number, a one-time code, or credentials issued to the user.',
            'You are responsible for keeping your login details confidential and for all activity under your account.',
            'You must notify the system administrator immediately if you become aware of unauthorized use of your account.',
          ],
        },
        {
          type: 'heading',
          text: '3. Permitted Use and Prohibited Conduct',
        },
        {
          type: 'paragraph',
          text: 'You agree not to use the Application:',
          contact: false,
        },
        {
          type: 'list',
          items: [
            'In any way that is unlawful or that infringes the rights of others, including their privacy and dignity.',
            'To submit false, misleading, or unauthorized information.',
            'To access data, accounts, or systems not intended for you, or to interfere with the operation of the Service.',
            'To copy, distribute, or sell information from the system for purposes other than authorized matchmaking.',
            'To upload abusive, harassing, discriminatory, or unlawful content.',
          ],
        },
        {
          type: 'heading',
          text: '4. Content and Personal Information',
        },
        {
          type: 'paragraph',
          text: 'Information and images uploaded to the Application are provided by users or matchmakers, and you are responsible for ensuring that you have the consent and/or legal authority to upload them. For how personal information is collected, used, and stored, please see the Privacy Policy.',
          contact: false,
        },
        {
          type: 'heading',
          text: '5. Intellectual Property',
        },
        {
          type: 'paragraph',
          text: 'The Application, its design, software, logo, and content not provided by users are owned by The Matchers or its licensors. You may not copy, modify, or distribute any part of the Service without prior written permission.',
          contact: false,
        },
        {
          type: 'heading',
          text: '6. Availability of the Service',
        },
        {
          type: 'paragraph',
          text: 'We make reasonable efforts to provide a continuous and reliable Service, but uninterrupted availability cannot be guaranteed. The Service may be temporarily unavailable for maintenance, updates, or due to faults, and some features may change from time to time.',
          contact: false,
        },
        {
          type: 'heading',
          text: '7. Limitation of Liability, Indemnification and Dispute Resolution',
        },
        {
          type: 'paragraph',
          text: 'The Service is provided "AS IS". The Application is a tool to assist matchmaking and is not a substitute for personal or professional judgment. To the fullest extent permitted by law:',
          contact: false,
        },
        {
          type: 'list',
          items: [
            'The Matchers, its operators, developers, and partners shall not be liable for indirect, incidental, consequential, or punitive damages, loss of profits, opportunities, reputation, or data, or any damage arising from a decision made on the basis of information in the Application or from the conduct of another user.',
            'The total liability of The Matchers for any matter arising from the Service shall not exceed NIS 1,000 or the amount paid by the user for the Service in the six months preceding the event, whichever is higher.',
            'You agree to indemnify and hold harmless The Matchers, its operators and developers from any claim, demand, or expense (including reasonable legal fees) arising from a breach of these terms, from content or information you uploaded, or from misuse of the Service.',
            'Before filing any claim, the parties shall notify each other in writing and attempt to resolve the dispute through good-faith negotiation for 30 days.',
          ],
        },
        {
          type: 'paragraph',
          text: 'Nothing in this section limits rights that cannot be waived under applicable law, including consumer rights under the Israeli Consumer Protection Law, or liability for death, personal injury, or intentional or gross negligent conduct.',
          contact: false,
        },
        {
          type: 'heading',
          text: '8. Suspension and Termination',
        },
        {
          type: 'paragraph',
          text: 'We may suspend or close an account that violates these Terms of Use, or in case of misuse or a security concern. A user may request account closure or deletion at any time by contacting the email address listed at the end of this document.',
          contact: false,
        },
        {
          type: 'heading',
          text: '9. Changes to These Terms',
        },
        {
          type: 'paragraph',
          text: 'We may update these Terms of Use from time to time. The latest revision date will appear at the top of this page. Continued use of the Application after an update constitutes acceptance of the revised terms, where permitted by law.',
          contact: false,
        },
        {
          type: 'heading',
          text: '10. Governing Law and Jurisdiction',
        },
        {
          type: 'paragraph',
          text: 'These Terms of Use are governed by the laws of the State of Israel. Subject to applicable law, the competent courts of the Tel Aviv district shall have exclusive jurisdiction over any dispute arising from the use of the Service.',
          contact: false,
        },
        {
          type: 'heading',
          text: '11. Notifications',
        },
        {
          type: 'paragraph',
          text: 'The Application may send push notifications about matches, meetings, messages, and system updates. Receiving notifications is optional: you may tick the consent box when signing in, but you are not required to. You can use the Application even if you did not agree or if you denied notification permission in your device settings. Without notifications, updates may arrive late or not at all. You can change notification permissions in your device settings at any time.',
          contact: false,
        },
        {
          type: 'heading',
          text: '12. Matchmaking Fees',
        },
        {
          type: 'paragraph',
          text: 'Any agreement on matchmaking fees, including their amount, payment dates, and method of payment, is made solely between the matchmaker and the candidate. The Matchers is not a party to that agreement and is not responsible for it, its terms, its performance, or any dispute relating to it.',
          contact: false,
        },
        {
          type: 'heading',
          text: '13. Contact Us',
        },
        {
          type: 'paragraph',
          text: 'For questions or requests regarding these Terms of Use, contact: shiranmatch@gmail.com',
          contact: true,
        },
      ],
    },
  },
  privacy: {
    he: {
      title: 'מדיניות פרטיות – The Matchers',
      meta: 'עדכון אחרון: 17 ביולי 2026',
      blocks: [
        {
          type: 'paragraph',
          text: 'The Matchers מכבדת את פרטיות המשתמשים. מדיניות זו מסבירה אילו נתונים עשויים להיאסף בעת השימוש באפליקציה, כיצד אנו משתמשים בהם, כיצד הם נשמרים ומהן זכויות המשתמשים.',
          contact: false,
        },
        {
          type: 'heading',
          text: '1. מידע שאנו עשויים לאסוף',
        },
        {
          type: 'list',
          items: [
            'פרטי זיהוי ויצירת קשר, כגון שם ומספר טלפון.',
            'פרטי פרופיל וכרטיס שידוכים שהמשתמש או השדכן מזינים, לרבות פרטים אישיים, העדפות ותמונות.',
            'מידע הקשור להצעות שידוכים, סטטוסים, התכתבויות או פעולות שבוצעו באפליקציה.',
            'מזהה מכשיר או אסימון התראות לצורך שליחת התראות Push.',
            'מידע טכני בסיסי, כגון סוג מכשיר, מערכת הפעלה ונתוני תקלות, ככל שנאספים על ידי שירותי התשתית.',
          ],
        },
        {
          type: 'heading',
          text: '2. מטרות השימוש במידע',
        },
        {
          type: 'list',
          items: [
            'יצירת חשבון, אימות משתמשים ומתן גישה לאפליקציה.',
            'ניהול כרטיסי שידוכים, הצעות, התאמות ותקשורת רלוונטית.',
            'שליחת התראות ועדכונים הקשורים לשירות.',
            'מתן תמיכה, טיפול בתקלות, אבטחת השירות ומניעת שימוש לרעה.',
            'שיפור חוויית המשתמש ותפקוד האפליקציה.',
          ],
        },
        {
          type: 'heading',
          text: '3. שירותי צד שלישי',
        },
        {
          type: 'paragraph',
          text: 'האפליקציה עשויה להשתמש בשירותי Google Firebase, לרבות אימות משתמשים, אחסון נתונים, אחסון קבצים, שליחת התראות ושירותי תשתית נוספים. מידע עשוי להיות מעובד על ידי ספקים אלה בהתאם למדיניות הפרטיות שלהם ולמטרות הנדרשות להפעלת השירות.',
          contact: false,
        },
        {
          type: 'heading',
          text: '4. שיתוף מידע',
        },
        {
          type: 'paragraph',
          text: 'איננו מוכרים מידע אישי. מידע עשוי להיות משותף רק עם משתמשים מורשים במסגרת תהליך השידוכים, עם ספקי תשתית הנדרשים להפעלת האפליקציה, כאשר הדבר נדרש על פי דין, או לצורך הגנה על זכויות, בטיחות ואבטחת המשתמשים והשירות.',
          contact: false,
        },
        {
          type: 'heading',
          text: '5. שמירת מידע ואבטחתו',
        },
        {
          type: 'paragraph',
          text: 'אנו נוקטים אמצעים סבירים להגנת המידע. עם זאת, אין שיטת אחסון או העברה אלקטרונית המבטיחה אבטחה מוחלטת. המידע נשמר כל עוד הוא נחוץ למטרות המתוארות במדיניות זו, לצורך מתן השירות, עמידה בחובות משפטיות, יישוב מחלוקות ואכיפת הסכמים.',
          contact: false,
        },
        {
          type: 'heading',
          text: '6. תמונות והרשאות מכשיר',
        },
        {
          type: 'paragraph',
          text: 'כאשר המשתמש בוחר להעלות תמונת פרופיל או תמונה לכרטיס שידוכים, האפליקציה עשויה לבקש גישה לתמונות במכשיר. הגישה משמשת רק לצורך הפעולה שהמשתמש ביקש, בהתאם להרשאות שניתנו במכשיר.',
          contact: false,
        },
        {
          type: 'heading',
          text: '7. פרטיות ילדים',
        },
        {
          type: 'paragraph',
          text: 'האפליקציה אינה מיועדת לילדים מתחת לגיל 13. אין למסור באמצעות האפליקציה מידע של ילד מתחת לגיל זה. אם נודע לנו כי נאסף מידע כאמור שלא כדין, נפעל למחיקתו בהתאם לצורך.',
          contact: false,
        },
        {
          type: 'heading',
          text: '8. זכויות המשתמש',
        },
        {
          type: 'paragraph',
          text: 'ניתן לפנות אלינו בבקשה לעיין במידע אישי, לעדכנו, לתקנו או למחוק אותו, בכפוף לדין ולצרכים לגיטימיים של השירות. ניתן גם לבקש הפסקת שימוש בחשבון או מחיקתו.',
          contact: false,
        },
        {
          type: 'heading',
          text: '9. שינויים במדיניות',
        },
        {
          type: 'paragraph',
          text: 'אנו רשאים לעדכן מדיניות זו מעת לעת. מועד העדכון האחרון יופיע בראש הדף. המשך שימוש באפליקציה לאחר עדכון המדיניות מהווה הסכמה למדיניות המעודכנת, ככל שהדבר מותר לפי דין.',
          contact: false,
        },
        {
          type: 'heading',
          text: '10. יצירת קשר',
        },
        {
          type: 'paragraph',
          text: 'לשאלות, בקשות או פניות בנושא פרטיות ניתן ליצור קשר בדוא״ל: shiranmatch@gmail.com',
          contact: true,
        },
      ],
    },
    en: {
      title: 'Privacy Policy – The Matchers',
      meta: 'Last updated: July 17, 2026',
      blocks: [
        {
          type: 'paragraph',
          text: 'The Matchers respects user privacy. This Privacy Policy explains what information may be collected when using the application, how it is used, how it is stored, and the rights available to users.',
          contact: false,
        },
        {
          type: 'heading',
          text: '1. Information We May Collect',
        },
        {
          type: 'list',
          items: [
            'Identification and contact information, such as name and phone number.',
            'Profile and matchmaking-card information entered by a user or matchmaker, including personal details, preferences, and photos.',
            'Information relating to matchmaking suggestions, statuses, messages, or actions performed in the application.',
            'Device identifiers or notification tokens used to deliver push notifications.',
            'Basic technical information, such as device type, operating system, and crash data, where collected by infrastructure providers.',
          ],
        },
        {
          type: 'heading',
          text: '2. How We Use Information',
        },
        {
          type: 'list',
          items: [
            'To create accounts, authenticate users, and provide access to the application.',
            'To manage matchmaking profiles, suggestions, matches, and related communications.',
            'To send service-related notifications and updates.',
            'To provide support, troubleshoot issues, secure the service, and prevent misuse.',
            'To improve user experience and application functionality.',
          ],
        },
        {
          type: 'heading',
          text: '3. Third-Party Services',
        },
        {
          type: 'paragraph',
          text: 'The application may use Google Firebase services, including authentication, database services, file storage, push notifications, and other infrastructure services. Information may be processed by these providers under their own privacy terms and only as needed to operate the service.',
          contact: false,
        },
        {
          type: 'heading',
          text: '4. Sharing of Information',
        },
        {
          type: 'paragraph',
          text: 'We do not sell personal information. Information may be shared only with authorized users as part of the matchmaking process, with service providers required to operate the application, when required by law, or when necessary to protect users, rights, safety, and security.',
          contact: false,
        },
        {
          type: 'heading',
          text: '5. Data Retention and Security',
        },
        {
          type: 'paragraph',
          text: 'We use reasonable safeguards to protect information. However, no electronic storage or transmission method is completely secure. Information is retained for as long as necessary to provide the service, comply with legal obligations, resolve disputes, and enforce agreements.',
          contact: false,
        },
        {
          type: 'heading',
          text: '6. Photos and Device Permissions',
        },
        {
          type: 'paragraph',
          text: 'When a user chooses to upload a profile photo or matchmaking-card image, the application may request access to photos stored on the device. Access is used only to complete the action requested by the user and according to permissions granted on the device.',
          contact: false,
        },
        {
          type: 'heading',
          text: '7. Children’s Privacy',
        },
        {
          type: 'paragraph',
          text: 'The application is not intended for children under the age of 13. Information relating to a child under 13 should not be submitted through the application. If we learn that such information was collected unlawfully, we will take appropriate steps to delete it.',
          contact: false,
        },
        {
          type: 'heading',
          text: '8. User Rights',
        },
        {
          type: 'paragraph',
          text: 'Users may contact us to request access to, correction of, updating of, or deletion of personal information, subject to applicable law and legitimate service needs. Users may also request account closure or deletion.',
          contact: false,
        },
        {
          type: 'heading',
          text: '9. Changes to This Policy',
        },
        {
          type: 'paragraph',
          text: 'We may update this Privacy Policy from time to time. The latest revision date will appear at the top of this page. Continued use of the application after an update constitutes acceptance of the revised policy where permitted by law.',
          contact: false,
        },
        {
          type: 'heading',
          text: '10. Contact Us',
        },
        {
          type: 'paragraph',
          text: 'For privacy questions or requests, contact: shiranmatch@gmail.com',
          contact: true,
        },
      ],
    },
  },
};

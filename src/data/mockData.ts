import type { Limudiyit, Company, LeaderboardEntry } from '../types';

export const mockCompanies: Company[] = [
  { id: '1', name: "פלוגה א'", averageScore: 85, completionRate: 0.9, rank: 1, fillingsCount: 142, successRate: 92 },
  { id: '2', name: "פלוגה ב'", averageScore: 78, completionRate: 0.75, rank: 2, fillingsCount: 128, successRate: 85 },
  { id: '3', name: "פלוגה ג'", averageScore: 72, completionRate: 0.6, rank: 3, fillingsCount: 115, successRate: 81 },
  { id: '4', name: "פלוגה ד'", averageScore: 65, completionRate: 0.4, rank: 4, fillingsCount: 98, successRate: 78 },
];

export const mockLeaderboard: LeaderboardEntry[] = [
  { id: 'u1', name: 'יוסי כהן', score: 98, time: '02:45', companyId: '1' },
  { id: 'u2', name: 'אבי לוי', score: 95, time: '03:12', companyId: '1' },
  { id: 'u3', name: 'דניאל משה', score: 92, time: '02:58', companyId: '2' },
  { id: 'u4', name: 'מירי רגב', score: 90, time: '03:30', companyId: '1' },
  { id: 'u5', name: 'אסף הראל', score: 88, time: '04:10', companyId: '3' },
  { id: 'u6', name: 'נעמה שיר', score: 87, time: '03:45', companyId: '2' },
  { id: 'u7', name: 'איתי גור', score: 85, time: '05:01', companyId: '4' },
  { id: 'u8', name: 'רחל אברהם', score: 82, time: '04:22', companyId: '3' },
  { id: 'u9', name: 'שירה פרידמן', score: 80, time: '03:15', companyId: '1' },
  { id: 'u10', name: 'אלון גל', score: 78, time: '06:12', companyId: '2' },
];

export const mockLimudiyot: Limudiyit[] = [
  {
    id: 'micro-1',
    title: 'מיקרו-לימודית ראשונה — מנהיגות',
    description: 'סיפורי מנהיגות מהתנ"ך — מוקדמות',
    isLocked: false,
    stories: [
      {
        id: '1',
        title: 'יהושע מוביל את העם אל הארץ',
        reference: 'יהושע פרק א\'',
        text: 'וַיְהִי אַחֲרֵי מוֹת מֹשֶׁה עֶבֶד יְהוָה וַיֹּאמֶר יְהוָה אֶל יְהוֹשֻׁעַ בִּן נוּן מְשָׁרֵת מֹשֶׁה לֵאמֹר. מֹשֶׁה עַבְדִּי מֵת וְעַתָּה קוּם עֲבֹר אֶת הַיַּרְדֵּן הַזֶּה אַתָּה וְכָל הָעָם הַזֶּה אֶל הָאָרֶץ אֲשֶׁר אָנֹכִי נֹתֵן לָהֶם לִבְנֵי יִשְׂרָאֵל...',
        summary: 'לאחר מות משה, ה\' מצווה את יהושע להוביל את עם ישראל לארץ המובטחת ומחזק אותו במילים "חזק ואמץ".',
        glossary: [
          { word: 'משרת משה', meaning: 'עוזרו של משה' },
          { word: 'עבור את הירדן', meaning: 'חצה את הנהר' }
        ],
        background: 'ספר יהושע פותח את תקופת הכניסה לארץ לאחר 40 שנה במדבר.',
        extensions: 'ניתן לראות במנהיגות יהושע המשכיות למשה מחד, וייחודיות צבאית מאידך.',
        mapLocation: { lat: 31.8, lng: 35.5, name: 'נהר הירדן' },
        isCompleted: false
      }
    ]
  },
  {
    id: 'micro-2',
    title: 'מיקרו-לימודית שנייה — גבורה',
    description: 'סיפורי גבורה צבאית',
    isLocked: true,
    stories: []
  }
];

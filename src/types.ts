export type Subject = 
  | 'Texnologiya'
  | 'Matematika' 
  | 'Fizika' 
  | 'Ingliz tili' 
  | 'Tarix' 
  | 'Biologiya' 
  | 'Kimyo' 
  | 'Ona tili' 
  | 'Informatika' 
  | 'Mantiq'
  | string;

export interface UserStats {
  duelsWon: number;
  duelsPlayed: number;
  testsCompleted: number;
  reviewsGiven: number;
  mathHighStreak: number;
  questsCompleted: number;
  boardGamesWon?: number;
}

export interface User {
  id: string;
  /** 5-xonali noyob o'quvchi ID raqami (coin almashish uchun) */
  studentNumber?: string;
  username: string;
  fullName: string;
  password?: string;
  grade: string; // e.g. "8-B"
  bio: string;
  favoriteTeacher: string;
  bestFriend: string;
  avatar: string; // Real image data URL or image link, NOT an emoji
  coins: number;
  xp: number;
  level: number;
  badges: string[];
  inventory: string[]; // Xarid qilingan buyumlar
  stats: UserStats;
  claimedPromos: string[];
  lastDailyBonusDate?: string; // YYYY-MM-DD
  dailyBonusStreak?: number;   // 1 to 7
  createdAt: string;
}

export interface TeacherAccount {
  id: string;
  fullName: string;
  subject: string;
  username: string;
  password?: string;
  createdAt: string;
}

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  iconName: string; // Lucide icon identifier
  category: string;
  requiredCondition: string;
}

export interface TestQuestion {
  id: string;
  subject: Subject;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  points: number;
  // --- savol banki kengaytmalari ---
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
  imageUrl?: string;
  draft?: boolean;      // draft/publish
  answeredCount?: number;
  correctCount?: number;
}

export interface PromoCode {
  id: string;
  code: string;
  coins: number;
  xp: number;
  active: boolean;
  maxUses: number;
  usedCount: number;
  description: string;
}

export interface TeacherCriteria {
  teaching: number;   // Dars o'tish mahorati
  ethics: number;     // Odob-axloq va muomala
  care: number;       // O'quvchilarga g'amxo'rlik
  engaging: number;   // Qiziqarli mashg'ulotlar
  fairness: number;   // Adolatlilik
}

export interface TeacherReview {
  id: string;
  teacherId: string;
  studentName: string;
  isAnonymous: boolean;
  ratings: TeacherCriteria;
  comment: string;
  date: string;
  likes: number;
}

export interface Teacher {
  id: string;
  fullName: string;
  subject: string;
  isClassMaster: boolean;
  className?: string; // e.g. "8-B sinf rahbari"
  avatar: string; // Real image or photo URL
  bio: string;
  reviewsCount: number;
  averageRating: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  type: 'info' | 'important' | 'event';
  author: string;
}

export interface SiteSettings {
  schoolName: string;
  heroTitle: string;
  heroSubtitle: string;
  motto: string;
  footerText: string;
}

export type HomeworkStatus = 'todo' | 'submitted' | 'graded';

export interface HomeworkSubmission {
  id: string;
  userId: string;
  userName?: string;
  content?: string;       // o'quvchi javob matni
  attachmentUrl?: string; // biriktirilgan fayl/havola
  submittedAt: string;    // ISO
  status: HomeworkStatus;
  score?: number;         // ustoz bahosi (0..maxScore)
  feedback?: string;      // ustoz izohi
  gradedAt?: string;
}

export interface HomeworkItem {
  id: string;
  subject: Subject;
  task: string;
  dueDate: string;
  completed: boolean;                 // eski maydon (orqaga moslik); per-o'quvchi holat completedBy da
  // --- kengaytmalar ---
  description?: string;
  classId?: string;                   // qaysi sinfga berilgan
  teacherId?: string;                 // vazifani bergan ustoz
  createdBy?: string;
  createdAt?: string;
  attachmentUrl?: string;             // ustoz biriktirgan material
  maxScore?: number;                  // maksimal ball (default 100)
  completedBy?: string[];             // per-o'quvchi bajarilgan (userId)
  submissions?: HomeworkSubmission[]; // o'quvchi topshiriqlari
}

export interface LibraryBook {
  id: string;
  title: string;
  grade: string;
  subject: Subject;
  author: string;
  pages: number;
  summary: string;
  readTime: string;
  fileUrl?: string; // Elektron kitob / PDF havolasi
  content?: string; // Elektron konspekt yoki boblar matni
  // --- kengaytmalar ---
  coverUrl?: string;
  type?: 'book' | 'pdf' | 'video' | 'link' | 'note';
  tags?: string[];
  addedAt?: string;
  downloads?: number;
  readCount?: number;
}

// Bank: coin kredit + bo'lib to'lash
export type CreditStatus = 'active' | 'paid';
export interface CoinCredit {
  id: string;
  userId: string;
  principal: number;       // qarz (coin)
  total: number;           // jami to'lanadigan (coin)
  paid: number;            // to'langan
  remaining: number;       // qolgan
  installmentAmount: number; // har bo'lib (coin)
  installmentsTotal: number;
  installmentsPaid: number;
  status: CreditStatus;
  createdAt: string;
  paidAt?: string;
}

// Baraban (spin wheel)
export type WheelKey = 'c1' | 'c100' | 'c500' | 'c7000' | 'unlucky';
export interface WheelSegment { key: WheelKey; label: string; coins: number; weight: number; never?: boolean; color: string }
export interface SpinState { userId: string; date: string; used: number }

// Haftalik jamoa bellashuvi (match)
export interface WeeklyBattleMatch {
  id: string;
  weekStart: string;          // hafta
  teamAId: string; teamAName: string; scoreA: number;
  teamBId: string; teamBName: string; scoreB: number;
  winnerTeamId?: string;      // hafta jamoasi
  winnerTeamName?: string;
  createdAt: string;
}

// Jamoa (o'quvchi o'zi yaratadi)
export interface Team {
  id: string;
  name: string;
  ownerId: string;       // kim yaratdi
  ownerName: string;
  memberIds: string[];   // a'zolar
  inviteCode: string;    // qo'shilish kodi
  createdAt: string;
  // --- kengaytmalar: jamoa coin + reyting ---
  coins?: number;        // jamoa jami coin (a'zolardan 25% ulush)
  weeklyCoins?: number;  // bu haftada yig'ilgan
  weekStart?: string;    // hafta boshi (ISO date)
}

export interface SchoolClass {
  id: string;
  name: string;          // masalan "8-B"
  grade?: string;        // "8"
  inviteCode: string;    // o'quvchi qo'shilish kodi
  teacherIds: string[];  // ustoz akkaunt idlari
  studentIds: string[];  // o'quvchi idlari
  createdAt: string;
}

export type BoardGameType = 'chess' | 'checkers';
export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface BoardGameRoom {
  code: string;
  gameType: BoardGameType;
  hostId: string;
  hostName: string;
  hostAvatar?: string;
  hostGrade?: string;
  guestId?: string;
  guestName?: string;
  guestAvatar?: string;
  guestGrade?: string;
  boardState: string; // JSON serialized matrix
  currentTurn: 'white' | 'black';
  status: 'waiting' | 'playing' | 'white_won' | 'black_won' | 'draw';
  winner?: 'white' | 'black' | 'draw';
  moveHistory: string[];
  lastUpdated: number;
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  completed: boolean;
  type: 'duel' | 'math' | 'homework' | 'review' | 'book' | 'chess';
}

export interface ShopItem {
  id: string;
  title: string;
  price: number;
  description: string;
  category: 'badge' | 'status' | 'frame';
  iconName: string;
}

export interface LessonScheduleItem {
  id: string;
  day: 'Dushanba' | 'Seshanba' | 'Chorshanba' | 'Payshanba' | 'Juma' | 'Shanba';
  time: string;
  subject: string;
  room: string;
  teacher: string;
  // --- kengaytmalar ---
  classId?: string;    // qaysi sinf
  date?: string;       // aniq sana (YYYY-MM-DD), bo'lsa haftalik shablondan ustun
  notes?: string;
  homeworkId?: string; // shu darsga bog'langan vazifa
}

// Vijdon burchagi: coin evaziga mahsulot (admin qo'shadi)
export interface VijdonProduct {
  id: string;
  title: string;
  description?: string;
  priceCoins: number;   // narx (coin)
  imageUrl?: string;
  category?: string;
  stock?: number;       // qolgan soni (undefined = cheksiz)
  createdAt: string;
  addedBy?: string;     // admin/ustoz id
}

// Savdo (o'quvchilar bozori): ortib qolgan buyum sotuvi
export type ClassifiedStatus = 'active' | 'sold' | 'removed';

export interface ClassifiedItem {
  id: string;
  title: string;        // tovar nomi (masalan: ruchka, daftar)
  category?: string;    // kategoriya
  description?: string;
  price: number;        // narx (so'm; 0 = bepul)
  quantity: number;     // soni (qolgan)
  className: string;    // sinf (masalan 8-B)
  ownerId: string;      // kim berdi
  ownerName: string;    // ism familya
  ownerClass?: string;
  contact?: string;     // kontakt
  photoUrl?: string;
  status: ClassifiedStatus;
  claimedBy?: string;   // kim oldi (userId)
  claimedByName?: string;
  claimedAt?: string;
  createdAt: string;
}

export type NotificationType = 'homework' | 'grade' | 'announcement' | 'quest' | 'schedule' | 'system';

export interface AppNotification {
  id: string;
  userId?: string;     // kimga (bo'sh = hammaga)
  classId?: string;    // sinfga
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;   // ISO
  link?: string;       // tab kaliti
}

export interface RealGameRoom {
  code: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  hostGrade: string;
  guestId?: string;
  guestName?: string;
  guestAvatar?: string;
  guestGrade?: string;
  subject: Subject | 'Aralash';
  status: 'waiting' | 'ready' | 'playing' | 'finished';
  questions: TestQuestion[];
  currentQIndex: number;
  hostScore: number;
  guestScore: number;
  hostAnswer: number | null;
  guestAnswer: number | null;
  hostAnswerTime: number | null;
  guestAnswerTime: number | null;
  roundTimeLeft: number;
  roundOver: boolean;
  winnerId?: string | 'draw';
  lastUpdated: number;
}

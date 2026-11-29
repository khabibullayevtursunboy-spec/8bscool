// Minimal i18n infra (uz/ru/en). To'liq matn tarjimasi bosqichma-bosqich qo'shiladi.
export type Lang = 'uz' | 'ru' | 'en';
const LANG_KEY = 'maktab29_lang';

const dict: Record<Lang, Record<string, string>> = {
  uz: {
    home: 'Bosh sahifa', tests: 'Fan Testlari', homework: 'Uy vazifalari', schedule: 'Dars jadvali',
    notifications: 'Bildirishnomalar', classes: 'Sinflar', progress: 'Progress', leaderboard: 'Reyting',
    library: 'Kutubxona', quests: "Missiyalar & Do'kon", logout: 'Chiqish', login: 'Kirish',
    submit: 'Topshirish', grade: 'Baho', cancel: 'Bekor qilish', save: 'Saqlash',
  },
  ru: {
    home: 'Главная', tests: 'Тесты', homework: 'Домашние задания', schedule: 'Расписание',
    notifications: 'Уведомления', classes: 'Классы', progress: 'Прогресс', leaderboard: 'Рейтинг',
    library: 'Библиотека', quests: 'Квесты и магазин', logout: 'Выход', login: 'Вход',
    submit: 'Отправить', grade: 'Оценка', cancel: 'Отмена', save: 'Сохранить',
  },
  en: {
    home: 'Home', tests: 'Tests', homework: 'Homework', schedule: 'Schedule',
    notifications: 'Notifications', classes: 'Classes', progress: 'Progress', leaderboard: 'Leaderboard',
    library: 'Library', quests: 'Quests & Shop', logout: 'Logout', login: 'Login',
    submit: 'Submit', grade: 'Grade', cancel: 'Cancel', save: 'Save',
  },
};

export function getLang(): Lang {
  try { const l = localStorage.getItem(LANG_KEY); if (l === 'uz' || l === 'ru' || l === 'en') return l; } catch { /* ignore */ }
  return 'uz';
}
export function setLang(lang: Lang) { try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ } }
export function t(key: string, lang: Lang = getLang()): string { return dict[lang][key] ?? dict.uz[key] ?? key; }

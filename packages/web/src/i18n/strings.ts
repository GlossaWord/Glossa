export type Lang = "en" | "uk";

// Ukrainian strings marked "draft" were written for the app, not taken from the approved design cards.
import { settingsEn, settingsUk } from "./settings";

export const strings = {
  en: {
    ...settingsEn,
    guide: "Guide",
    logIn: "Log in",
    logOut: "Log out",
    tagline: "C1 vocabulary, one lesson at a time.",
    loginHint: "Log in to save your progress.",
    quiz: "Quiz",
    vocabulary: "Vocabulary",
    practice: "Practice",
    settings: "Settings",
    back: "Back",
    soon: "This screen is built next.",
    // auth
    authTagline: "Learn C1 English vocabulary.",
    email: "Email",
    password: "Password",
    passwordNew: "Password (8+ characters)",
    signIn: "Sign in",
    signingIn: "Signing in…",
    noAccount: "No account?",
    createOne: "Create one",
    createAccount: "Create account",
    creating: "Creating…",
    haveAccount: "Have an account?",
    wrongLogin: "Wrong email or password.",
    wrongLoginHint: "Check both and try again.",
    emailTaken: "This email is already registered. Sign in instead.",
    passwordShort: "Use at least 8 characters. You have {n}.",
    fieldEmpty: "Fill in this field.",
    emailInvalid: "Enter a valid email address.",
    // lessons
    quizLessons: "Quiz · Lessons",
    vocabSets: "Vocabulary · Sets",
    practiceLessons: "Practice · Lessons",
    practiceIntro: "Words from Easy lessons you have completed.",
    easy: "Easy",
    hard: "Hard",
    words: "{n} words",
    word1: "{n} word",
    done: "Done",
    start: "Start",
    locked: "Locked",
    ownWords: "Own Words",
    ownSetsCount: "{n} / 20 sets",
    c1Sets: "C1 sets",
    set: "Set",
    practiceEmptyTitle: "Nothing to practise yet",
    practiceEmptyBody: "Complete an Easy lesson in Quiz first. Its words will appear here.",
    goToQuiz: "Go to Quiz",
    lockedTitle: "This lesson is locked",
    lockedRule: "Finish {prev} with at least 1 heart to open {lesson}.",
    goTo: "Go to {lesson}",
    backToLessons: "Back to Lessons",
    loadFailed: "Can't reach Glossa",
    loadFailedHint: "Check your connection and try again.",
    retry: "Retry",
    heartsOf: "{n} of 3 hearts",
    lessonBuilt: "The lesson screen is built next.",
    synPrefix: "S:",
    wordOf: "Word {i} of {n}",
    secondsShort: "{n} s",
    leaveQuiz: "Leave quiz",
    wrongStatus: "Wrong. You lost a heart. The timer keeps running.",
    wrongLabel: "Wrong: {word}. {definition}",
    lessonCompleted: "Lesson completed",
    completedNext: "{lesson} done. {next} is now unlocked.",
    completedPlain: "{lesson} done.",
    outOfHearts: "Out of hearts",
    outOfHeartsBody: "You made 3 mistakes. Progress in this attempt was discarded.",
    timeUp: "Time is up",
    timeUpBody: "The 20 seconds for this word ran out. Progress in this attempt was discarded.",
    retryLesson: "Retry",
    saveFailed: "Couldn't save your result",
    saveFailedHint: "Your hearts are kept on this screen. Try again.",
    doYouKnow: "DO YOU KNOW",
    posv: "verb",
    posadj: "adjective",
    posn: "noun",
    posadv: "adverb",
    posother: "other",
    synonyms: "Synonyms",
    ukrainian: "Ukrainian",
    swipe: "swipe",
    prevWord: "Previous word",
    nextWord: "Next word",
    keyHint: "Drag the card or use the arrow keys. Space flips it.",
    flipCard: "Flip card",
    writeTwo: 'Write two sentences with "{word}".',
    sentenceN: "Sentence {n}",
    checkBtn: "Check my sentences",
    checkingBtn: "Checking…",
    checkingLong: "Checking your sentences…",
    tryAgain: "Try again",
    timeoutTitle: "Checking took too long.",
    timeoutBody: "The AI service did not answer in time, or the daily limit is used up. Your sentences are saved below.",
    checkAgain: "Check again",
    wordWheel: "Words",
    showWhy: "Show explanation",
    okLabel: "Correct",
    errLabel: "Needs a fix",
    finished: "Lesson finished",
    theme: "Theme",
    language: "Language",
  },
  uk: {
    ...settingsUk,
    guide: "Посібник",
    logIn: "Увійти",
    logOut: "Вийти",
    tagline: "Лексика C1: по одному уроку за раз.",
    loginHint: "Увійдіть, щоб зберігати прогрес.",
    quiz: "Вікторина",
    vocabulary: "Словник",
    practice: "Практика",
    settings: "Налаштування",
    back: "Назад",
    soon: "Цей екран буде наступним.",
    authTagline: "Вивчайте англійську лексику C1.", // draft
    email: "Електронна пошта", // draft
    password: "Пароль", // draft
    passwordNew: "Пароль (від 8 символів)", // draft
    signIn: "Увійти",
    signingIn: "Вхід…", // draft
    noAccount: "Немає облікового запису?", // draft
    createOne: "Створити", // draft
    createAccount: "Створити обліковий запис", // draft
    creating: "Створення…", // draft
    haveAccount: "Вже є обліковий запис?", // draft
    wrongLogin: "Неправильна пошта або пароль.", // draft
    wrongLoginHint: "Перевірте обидва поля й спробуйте ще раз.", // draft
    emailTaken: "Ця пошта вже зареєстрована. Увійдіть.", // draft
    passwordShort: "Використайте щонайменше 8 символів. Ви ввели {n}.", // draft
    fieldEmpty: "Заповніть це поле.", // draft
    emailInvalid: "Введіть дійсну адресу пошти.", // draft
    quizLessons: "Вікторина · Уроки",
    vocabSets: "Словник · Набори", // draft
    practiceLessons: "Практика · Уроки", // draft
    practiceIntro: "Слова з Легких уроків, які ви пройшли.", // draft
    easy: "Легкий",
    hard: "Складний",
    words: "{n} слів",
    word1: "{n} слово",
    done: "Готово",
    start: "Почати",
    locked: "Закрито",
    ownWords: "Власні слова", // draft
    ownSetsCount: "{n} / 20 наборів", // draft
    c1Sets: "Набори C1", // draft
    set: "Набір", // draft
    practiceEmptyTitle: "Поки нічого практикувати", // draft
    practiceEmptyBody: "Спершу пройдіть Легкий урок у Вікторині. Його слова з'являться тут.", // draft
    goToQuiz: "До Вікторини", // draft
    lockedTitle: "Цей урок закрито", // draft
    lockedRule: "Пройдіть {prev} принаймні з 1 серцем, щоб відкрити {lesson}.", // draft
    goTo: "До: {lesson}", // draft
    backToLessons: "Назад до уроків",
    loadFailed: "Не вдалося з'єднатися з Glossa", // draft
    loadFailedHint: "Перевірте з'єднання й спробуйте ще раз.", // draft
    retry: "Повторити", // draft
    heartsOf: "{n} із 3 сердець", // draft
    lessonBuilt: "Екран уроку буде наступним.", // draft
    synPrefix: "С:",
    wordOf: "Слово {i} з {n}",
    secondsShort: "{n} с",
    leaveQuiz: "Вийти з вікторини", // draft
    wrongStatus: "Неправильно. Ви втратили серце. Таймер іде.",
    wrongLabel: "Неправильно: {word}. {definition}", // draft
    lessonCompleted: "Урок пройдено",
    completedNext: "{lesson} пройдено. {next} тепер відкрито.",
    completedPlain: "{lesson} пройдено.",
    outOfHearts: "Серця закінчились", // draft
    outOfHeartsBody: "Ви зробили 3 помилки. Прогрес цієї спроби скасовано.", // draft
    timeUp: "Час вичерпано",
    timeUpBody: "20 секунд на це слово минуло. Прогрес цієї спроби скасовано.",
    retryLesson: "Спробувати знову",
    saveFailed: "Не вдалося зберегти результат", // draft
    saveFailedHint: "Ваші серця збережено на цьому екрані. Спробуйте ще раз.", // draft
    doYouKnow: "ЧИ ЗНАЄТЕ ВИ",
    posv: "дієслово",
    posadj: "прикметник", // draft
    posn: "іменник", // draft
    posadv: "прислівник", // draft
    posother: "інше", // draft
    synonyms: "Синоніми",
    ukrainian: "Переклад",
    swipe: "змах",
    prevWord: "Попереднє слово",
    nextWord: "Наступне слово",
    keyHint: "Перетягніть картку або користуйтеся стрілками. Пробіл перегортає її.", // draft
    flipCard: "Перегорнути картку", // draft
    writeTwo: 'Напишіть два речення зі словом "{word}".',
    sentenceN: "Речення {n}",
    checkBtn: "Перевірити речення",
    checkingBtn: "Перевірка…", // draft
    checkingLong: "Перевіряємо ваші речення…", // draft
    tryAgain: "Спробувати ще раз",
    timeoutTitle: "Перевірка тривала надто довго.",
    timeoutBody: "Сервіс ШІ не відповів вчасно, або денний ліміт вичерпано. Ваші речення збережено нижче.",
    checkAgain: "Перевірити ще раз",
    wordWheel: "Слова", // draft
    showWhy: "Показати пояснення", // draft
    okLabel: "Правильно", // draft
    errLabel: "Потрібно виправити", // draft
    finished: "Урок завершено", // draft
    theme: "Тема",
    language: "Мова",
  },
} satisfies Record<Lang, Record<string, string>>;

export type StringKey = keyof (typeof strings)["en"];

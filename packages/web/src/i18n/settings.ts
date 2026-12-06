// Strings for Settings, Support, Own Words and Moderate. Ukrainian text comes from the approved design cards unless marked draft.
export const settingsEn = {
  settingsTitle: "Settings",
  tabInterface: "interface",
  tabLanguage: "language",
  tabOwn: "own words",
  tabSupport: "support",
  tabGuide: "guide",
  tabModerate: "moderate",
  sections: "Sections",
  fontSize: "Font size",
  small: "Small",
  medium: "Medium",
  large: "Large",
  hearts: "Hearts",
  red: "Red",
  gold: "Gold",
  minimalism: "Minimalism",
  minimalismHint: "Practice shows only underlines. Tap for the reason.",
  on: "On",
  off: "Off",
  interfaceLanguage: "Interface language",
  translationsNote: "Translations in Vocabulary are always Ukrainian.",
  // support
  contactDev: "Contact the developer",
  supportPlaceholder: "Write a question or an idea",
  sendMessage: "Send message",
  sending: "Sending…",
  yourQuestions: "Your questions",
  waitingAnswer: "Waiting for an answer",
  answered: "Answered",
  developer: "Developer",
  messageSent: "Message sent",
  messageSentBody: "Thank you. You can send the next one in an hour.",
  notSent: "Message not sent.",
  notSentBody: "We could not reach the server. Your text is kept. Try again.",
  waitMinutes: "Please wait {n} {unit}.",
  minute: "minute",
  minutes: "minutes",
  oneAnHour: "You can send one message per hour. Your text is kept.",
  sendIn: "Send in {n} min",
  noMessages: "No messages yet",
  guestSupport: "Log in to send a question to the developer.",
  guestOwn: "Log in to manage your own words.",
  // own words
  wordsOf40: "{n} / 40 words",
  emptySet: "Empty · 0 / 40 words",
  createSet: "Create new set",
  addWordFirst: 'Add a word to "{name}" first. You can have one empty set at a time.',
  setName: "Set name",
  nameInUse: "This name is already in use.",
  nameEmpty: "Enter a set name.",
  createSetBtn: "Create set",
  cancel: "Cancel",
  addWord: "Add word",
  deleteSet: "Delete set",
  keepSet: "Keep set",
  rename: "Rename",
  save: "Save",
  setFull: "This set is full. Create a new set to keep adding words.",
  setLimit: "You can have up to 20 sets.",
  deleteSetQ: 'Delete "{name}"?',
  deleteSetBody: "This removes the set and its {n} words. You can not undo this.",
  addWordTitle: "Add word",
  editWord: "Edit word",
  wordLabel: "Word or phrase",
  definition: "Definition",
  posOptional: "Part of speech (optional)",
  synonymOptional: "Synonym (optional)",
  saveWord: "Save word",
  deleteWord: "Delete word",
  deleteWordQ: 'Delete "{word}"?',
  deleteWordBody: "This removes the word from Own Words. You can not undo this.",
  delete: "Delete",
  keepWord: "Keep word",
  required: "Required.",
  tooLong: "A card holds at most 1,000 characters (word and definition).",
  posShortN: "noun",
  posShortV: "verb",
  posShortAdj: "adj",
  posShortAdv: "adv",
  posShortOther: "other",
  noSets: "No sets yet",
  noSetsBody: "Create your first set in Settings. Name it anything, for example English B2.",
  // moderate
  moderateIntro: "{n} open. Oldest first, so the longest wait is on top.",
  waitingDays: "waiting {n} {unit}",
  day: "day",
  days: "days",
  spam: "Spam",
  question: "Question",
  markSpam: "Mark as spam",
  spamHint: "You still answer it. There is no decline.",
  spamMarked: "Marked as spam. Answer it anyway.",
  yourAnswer: "Your answer",
  sendAnswer: "Send answer",
  answerReturns: "The answer goes back to the user right away.",
  allAnswered: "All questions answered",
  newQuestions: "New questions appear here, oldest first.",
  userN: "User {n}",
  alreadyAnswered: "Someone else already answered this question.",
};

export const settingsUk: Record<keyof typeof settingsEn, string> = {
  settingsTitle: "Налаштування",
  tabInterface: "інтерфейс",
  tabLanguage: "мова", // draft
  tabOwn: "власні слова",
  tabSupport: "підтримка",
  tabGuide: "посібник",
  tabModerate: "модерація",
  sections: "Розділи", // draft
  fontSize: "Розмір шрифту",
  small: "Малий",
  medium: "Середній",
  large: "Великий",
  hearts: "Серця",
  red: "Червоні",
  gold: "Золоті",
  minimalism: "Мінімалізм",
  minimalismHint: "У практиці лише підкреслення. Торкніться, щоб побачити причину.",
  on: "Увімк.", // draft
  off: "Вимк.",
  interfaceLanguage: "Мова інтерфейсу", // draft
  translationsNote: "Переклади у Словнику завжди українською.", // draft
  contactDev: "Написати розробнику",
  supportPlaceholder: "Напишіть питання або ідею", // draft
  sendMessage: "Надіслати",
  sending: "Надсилання…", // draft
  yourQuestions: "Ваші запитання",
  waitingAnswer: "Очікує відповіді",
  answered: "Відповідь отримано",
  developer: "Розробник",
  messageSent: "Повідомлення надіслано", // draft
  messageSentBody: "Дякуємо. Наступне можна надіслати через годину.", // draft
  notSent: "Повідомлення не надіслано.", // draft
  notSentBody: "Не вдалося зв’язатися із сервером. Ваш текст збережено. Спробуйте ще раз.", // draft
  waitMinutes: "Зачекайте {n} {unit}.",
  minute: "хвилину",
  minutes: "хвилини", // plural form picked in code
  oneAnHour: "Можна надсилати одне повідомлення на годину. Ваш текст збережено.",
  sendIn: "Надіслати через {n} хв",
  noMessages: "Повідомлень ще немає", // draft
  guestSupport: "Увійдіть, щоб написати розробнику.", // draft
  guestOwn: "Увійдіть, щоб керувати власними словами.", // draft
  wordsOf40: "{n} / 40 слів",
  emptySet: "Порожній · 0 / 40 слів",
  createSet: "Створити набір",
  addWordFirst: "Спершу додайте слово до «{name}». Порожній набір може бути лише один.",
  setName: "Назва набору",
  nameInUse: "Ця назва вже використовується.",
  nameEmpty: "Введіть назву набору.", // draft
  createSetBtn: "Створити набір",
  cancel: "Скасувати",
  addWord: "Додати слово", // draft
  deleteSet: "Видалити набір", // draft
  keepSet: "Залишити набір", // draft
  rename: "Перейменувати", // draft
  save: "Зберегти", // draft
  setFull: "Набір заповнений. Створіть новий набір, щоб додавати слова далі.", // draft
  setLimit: "Можна мати до 20 наборів.", // draft
  deleteSetQ: "Видалити «{name}»?", // draft
  deleteSetBody: "Набір і його слова ({n}) буде видалено. Скасувати це не можна.", // draft
  addWordTitle: "Додати слово", // draft
  editWord: "Редагувати слово", // draft
  wordLabel: "Слово або фраза", // draft
  definition: "Визначення", // draft
  posOptional: "Частина мови (необов’язково)", // draft
  synonymOptional: "Синонім (необов’язково)", // draft
  saveWord: "Зберегти слово", // draft
  deleteWord: "Видалити слово", // draft
  deleteWordQ: "Видалити «{word}»?", // draft
  deleteWordBody: "Слово буде видалено з Власних слів. Скасувати це не можна.", // draft
  delete: "Видалити", // draft
  keepWord: "Залишити слово", // draft
  required: "Обов’язкове поле.", // draft
  tooLong: "Картка вміщує до 1000 символів (слово й визначення).", // draft
  posShortN: "ім.", // draft
  posShortV: "дієсл.", // draft
  posShortAdj: "прикм.", // draft
  posShortAdv: "присл.", // draft
  posShortOther: "інше", // draft
  noSets: "Наборів ще немає",
  noSetsBody: "Створіть перший набір у налаштуваннях. Назвіть як завгодно, наприклад English B2.",
  moderateIntro: "{n} відкритих. Найстаріші зверху: вони чекають найдовше.",
  waitingDays: "очікує {n} {unit}",
  day: "день",
  days: "дні", // plural form picked in code
  spam: "Спам",
  question: "Запитання",
  markSpam: "Позначити як спам",
  spamHint: "Відповісти все одно потрібно. Відхилити не можна.",
  spamMarked: "Позначено як спам. Все одно дайте відповідь.", // draft
  yourAnswer: "Ваша відповідь",
  sendAnswer: "Надіслати відповідь",
  answerReturns: "Відповідь одразу повернеться користувачеві.",
  allAnswered: "На всі запитання відповіли", // draft
  newQuestions: "Нові запитання з’являться тут, найстаріші зверху.", // draft
  userN: "Користувач {n}",
  alreadyAnswered: "На це запитання вже відповів хтось інший.", // draft
};

import type { Lang } from "./strings";

export type GuideSection = { title: string; items: string[] };

// Text of the Guide tab; Ukrainian matches the guide cards (UAMore, UADesktopMore).
const user: Record<Lang, GuideSection[]> = {
  en: [
    { title: "Account", items: ["Guests can read this guide and open Settings.", "Log in to save progress."] },
    { title: "Quiz", items: [
      "Pick Easy or Hard. 50 Easy lessons, 25 Hard.",
      "3 hearts, 20 seconds a word. A wrong answer costs a heart.",
      "Easy 1 and Hard 1 are open from the start. Finish a lesson with 1+ hearts to open the next one in the same level.",
      "Start with Easy: do a couple of Easy lessons, then one Hard lesson, and keep going like this to reinforce. If you already know the material, go straight to Hard.",
      "Each Hard lesson holds two Easy lessons. Finishing it opens them in Practice, so you never need to replay them.",
      "Replay any lesson to improve your hearts.",
    ] },
    { title: "Vocabulary", items: ["25 sets, always open. Tap a card to flip it.", "Swipe left for the next card, right for the previous one.", "Own words: create sets of up to 40 words in Settings."] },
    { title: "Practice", items: [
      "Words from your completed lessons: Easy lessons, and the two Easy lessons inside every Hard lesson you finished.",
      "Write two sentences. The checker underlines what is right and wrong.",
      "With Minimalism on, only the underlines show. Tap an underlined sentence to see why.",
    ] },
    { title: "Support", items: [
      "Open Settings, then support, to ask the developer a question or share an idea.",
      "You can send one message per hour. If it does not send, your text is kept.",
      "Answers appear on the same page under Your questions.",
      "Log in to send a message.",
    ] },
  ],
  uk: [
    { title: "Акаунт", items: ["Гості можуть читати цей посібник і відкривати налаштування.", "Увійдіть, щоб зберігати прогрес."] },
    { title: "Вікторина", items: [
      "Оберіть легкий або складний рівень. 50 легких уроків, 25 складних.",
      "3 серця, 20 секунд на слово. Помилка коштує серце.",
      "Легкий 1 і Складний 1 відкриті від початку. Пройдіть урок хоча б з 1 серцем, щоб відкрити наступний у тому самому рівні.",
      "Почніть з легких: пройдіть кілька легких уроків, потім один складний, і так далі для закріплення. Якщо матеріал вам добре знайомий, одразу беріться за складний рівень.",
      "Кожен складний урок містить два легкі. Після його проходження вони відкриваються в Практиці, тож повторювати їх не потрібно.",
      "Повторюйте будь-який урок, щоб покращити результат.",
    ] },
    { title: "Словник", items: ["25 наборів, завжди відкриті. Торкніться картки, щоб перевернути.", "Змах уліво — наступна картка, управо — попередня.", "Власні слова: створюйте набори до 40 слів у налаштуваннях."] },
    { title: "Практика", items: [
      "Слова з ваших пройдених уроків: легких, а також двох легких уроків усередині кожного пройденого складного.",
      "Напишіть два речення. Перевірка підкреслює правильне й помилкове.",
      "У режимі мінімалізму видно лише підкреслення. Торкніться підкресленого речення, щоб побачити причину.",
    ] },
    { title: "Підтримка", items: [
      "Відкрийте «Налаштування», потім «підтримка», щоб поставити запитання розробнику або поділитися ідеєю.",
      "Можна надсилати одне повідомлення на годину. Якщо воно не надішлеться, текст збережеться.",
      "Відповіді з’являються на тій самій сторінці в розділі «Ваші запитання».",
      "Щоб надіслати повідомлення, увійдіть в акаунт.",
    ] },
  ],
};

const moderate: Record<Lang, GuideSection> = {
  en: { title: "Moderate", items: [
    "Moderate comes after Support in the section menu.",
    "It lists open questions, oldest first: the ones waiting longest are at the top.",
    "Open a question, write your answer and press Send answer. It goes straight back to the user.",
    "Answer every question, spam too. If it looks like spam, tick Mark as spam, then still answer it. There is no decline.",
    "You can send your own questions on the Support page like any user.",
  ] },
  uk: { title: "Модерація", items: [
    "Модерація йде після підтримки в меню розділів.",
    "Тут відкриті запитання, найстаріші зверху: найдовше очікувані — першими.",
    "Відкрийте запитання, напишіть відповідь і натисніть «Надіслати відповідь». Вона одразу повернеться користувачеві.",
    "Відповідайте на кожне запитання, навіть на спам. Якщо це схоже на спам, позначте «Позначити як спам», а потім усе одно дайте відповідь. Відхилити не можна.",
    "Ви можете надсилати власні запитання на сторінці підтримки, як і будь-який користувач.",
  ] },
};

// Mouse and keyboard screens read a different Vocabulary line (drag and keys instead of swipe), as on the desktop guide card.
const desktopSwipe: Record<Lang, string> = {
  en: "Drag the card left for the next word and right for the previous one, or use the arrow keys. Press Space to flip it.",
  uk: "Перетягніть картку вліво для наступного слова, вправо — для попереднього, або користуйтеся стрілками. Пробіл перегортає картку.",
};

export function guideFor(lang: Lang, moderator: boolean, mouse: boolean): GuideSection[] {
  const base = user[lang].map((s, i) => (mouse && i === 2 ? { ...s, items: s.items.map((x, j) => (j === 1 ? desktopSwipe[lang] : x)) } : s));
  return moderator ? [...base, moderate[lang]] : base;
}

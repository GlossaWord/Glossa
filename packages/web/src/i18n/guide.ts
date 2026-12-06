import type { Lang } from "./strings";

export type GuideSection = { title: string; items: string[] };

// Text of the Guide tab; Ukrainian is the approved design copy. The Moderate section is drafted for Ukrainian.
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
  uk: { title: "Модерація", items: [ // draft
    "Модерація йде після Підтримки в меню розділів.",
    "Вона показує відкриті запитання, найстаріші зверху: ті, що чекають найдовше.",
    "Відкрийте запитання, напишіть відповідь і натисніть Надіслати відповідь. Вона одразу повернеться користувачеві.",
    "Відповідайте на кожне запитання, навіть на спам. Якщо схоже на спам, позначте його, але все одно дайте відповідь. Відхилити не можна.",
    "Власні запитання можна надсилати на сторінці Підтримки, як і будь-який користувач.",
  ] },
};

export const guideFor = (lang: Lang, moderator: boolean) => (moderator ? [...user[lang], moderate_(lang)] : user[lang]);
const moderate_ = (lang: Lang) => moderate[lang];

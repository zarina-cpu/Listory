export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "time"
  | "url"
  | "rating"
  | "progress"
  | "select"
  | "strings"
  | "palette"
  | "vaccines"
  | "secret";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  suffix?: string;
  placeholder?: string;
};

export type Vaccine = { name: string; date?: string; next?: string };

export type StatusCode = "planned" | "active" | "done";
export type Status = { code: StatusCode; label: string };

export type Template = {
  id: string;
  name: string;
  hint: string;
  icon: string;
  /** Placeholder of the main input. */
  prompt: string;
  /** Progress of an entry, kept in `data.status`. Used instead of the tick. */
  statuses?: Status[];
  /** Entries show a place for a photo even while they have none. */
  photo?: boolean;
  /** Present when entries can be ticked off. */
  doneLabel?: string;
  /** "pet": entries are cards that open a page of their own. */
  kind?: "habit" | "birthday" | "pet";
  fields: Field[];
};

const link: Field = { key: "url", label: "Ссылка", type: "url", placeholder: "https://" };
const rating: Field = { key: "rating", label: "Оценка", type: "rating" };
const price: Field = { key: "price", label: "Цена", type: "number" };

function statuses(planned: string, active: string | null, done: string): Status[] {
  return [
    { code: "planned", label: planned },
    ...(active ? [{ code: "active" as const, label: active }] : []),
    { code: "done", label: done },
  ];
}

export const TEMPLATES: Template[] = [
  {
    id: "custom", photo: true, name: "Свой список", hint: "Просто записи и заметки", icon: "list",
    prompt: "Новая запись", doneLabel: "Готово", fields: [],
  },
  {
    id: "pets", name: "Животные", hint: "Карточка, прививки, фото", icon: "paw",
    prompt: "Имя питомца", kind: "pet",
    fields: [
      { key: "year", label: "Год рождения", type: "number" },
      { key: "breed", label: "Порода", type: "text" },
      { key: "sex", label: "Пол", type: "select", options: ["Мальчик", "Девочка"] },
      { key: "weight", label: "Вес", type: "number", suffix: "кг" },
      { key: "chip", label: "Номер чипа", type: "text" },
      { key: "vet", label: "Ветеринар, клиника", type: "text" },
      { key: "about", label: "Описание", type: "textarea", placeholder: "Характер, привычки, корм, здоровье" },
      { key: "vaccines", label: "Прививки", type: "vaccines" },
    ],
  },
  {
    id: "shopping", name: "Покупки", hint: "Количество, цена", icon: "cart",
    prompt: "Что купить?", doneLabel: "Куплено",
    fields: [{ key: "quantity", label: "Количество", type: "text", placeholder: "2 шт." }, price],
  },
  {
    id: "todo", name: "Дела", hint: "Срок и приоритет", icon: "check",
    prompt: "Что нужно сделать?",
    statuses: statuses("Планирую", "Делаю", "Сделано"),
    fields: [
      { key: "due", label: "Срок", type: "date" },
      { key: "priority", label: "Приоритет", type: "select", options: ["Высокий", "Средний", "Низкий"] },
    ],
  },
  {
    id: "plans", name: "Планы", hint: "Цели и сроки", icon: "target",
    prompt: "Что планируете?",
    statuses: statuses("Планирую", "В процессе", "Выполнено"),
    fields: [
      { key: "due", label: "Срок", type: "date" },
      { key: "priority", label: "Приоритет", type: "select", options: ["Высокий", "Средний", "Низкий"] },
    ],
  },
  {
    id: "passwords", name: "Сайты и пароли", hint: "Пароль хранится зашифрованным", icon: "key",
    prompt: "Название сайта",
    fields: [
      link,
      { key: "login", label: "Логин", type: "text" },
      { key: "secret", label: "Пароль", type: "secret" },
    ],
  },
  {
    id: "movies", photo: true, name: "Фильмы", hint: "Постер, жанр, оценка", icon: "film",
    prompt: "Название фильма",
    statuses: statuses("Планирую посмотреть", "Смотрю", "Просмотрено"),
    fields: [
      { key: "year", label: "Год", type: "number" },
      { key: "genre", label: "Жанр", type: "text" },
      rating,
    ],
  },
  {
    id: "books", photo: true, name: "Книги", hint: "Автор, цитаты, оценка", icon: "book",
    prompt: "Название книги",
    statuses: statuses("Планирую прочитать", "Читаю", "Прочитано"),
    fields: [
      { key: "author", label: "Автор", type: "text" },
      rating,
      { key: "quotes", label: "Цитаты", type: "strings", placeholder: "Цитата из книги" },
    ],
  },
  {
    id: "habits", name: "Привычки", hint: "Отметки по дням", icon: "repeat",
    prompt: "Какую привычку развиваем?", kind: "habit", fields: [],
  },
  {
    id: "birthdays", photo: true, name: "Дни рождения", hint: "Сколько дней осталось", icon: "cake",
    prompt: "Чей день рождения?", kind: "birthday",
    fields: [
      { key: "date", label: "Дата рождения", type: "date" },
      { key: "gifts", label: "Идеи подарков", type: "textarea" },
    ],
  },
  {
    id: "travel", photo: true, name: "Путешествия", hint: "Место и даты", icon: "plane",
    prompt: "Куда поедем?",
    statuses: statuses("Планирую поехать", "В поездке", "Посещено"),
    fields: [
      { key: "place", label: "Место", type: "text", placeholder: "Город, страна" },
      { key: "from", label: "Начало", type: "date" },
      { key: "to", label: "Конец", type: "date" },
      link,
    ],
  },
  {
    id: "places", photo: true, name: "Места", hint: "Куда сходить", icon: "pin",
    prompt: "Название места",
    statuses: statuses("Планирую сходить", null, "Посещено"),
    fields: [{ key: "place", label: "Адрес", type: "text" }, { key: "date", label: "Дата", type: "date" }, link],
  },
  {
    id: "wishes", photo: true, name: "Желания", hint: "Цена и ссылка", icon: "gift",
    prompt: "Чего хочется?",
    statuses: statuses("Хочу", "Коплю", "Исполнено"), fields: [price, link],
  },
  {
    id: "dishes", photo: true, name: "Блюда", hint: "Что приготовить", icon: "utensils",
    prompt: "Название блюда",
    statuses: statuses("Планирую приготовить", "Готовлю", "Приготовлено"),
    fields: [
      { key: "meal", label: "Приём пищи", type: "select", options: ["Завтрак", "Обед", "Ужин", "Перекус"] },
      { key: "calories", label: "Калории", type: "number", suffix: "ккал" },
    ],
  },
  {
    id: "nutrition", name: "Питание", hint: "Приёмы пищи и калории", icon: "apple",
    prompt: "Что съели?",
    fields: [
      { key: "date", label: "Дата", type: "date" },
      { key: "meal", label: "Приём пищи", type: "select", options: ["Завтрак", "Обед", "Ужин", "Перекус"] },
      { key: "calories", label: "Калории", type: "number", suffix: "ккал" },
    ],
  },
  {
    id: "recipes", photo: true, name: "Рецепты", hint: "Ингредиенты и шаги", icon: "chef",
    prompt: "Название рецепта",
    statuses: statuses("Планирую приготовить", "Готовлю", "Приготовлено"),
    fields: [
      { key: "time", label: "Время", type: "number", suffix: "мин" },
      { key: "portions", label: "Порции", type: "number" },
      { key: "ingredients", label: "Ингредиенты", type: "textarea", placeholder: "Каждый с новой строки" },
      { key: "steps", label: "Шаги", type: "textarea" },
    ],
  },
  {
    id: "questions", name: "Вопросы", hint: "Вопрос и ответ", icon: "question",
    prompt: "Какой вопрос?",
    statuses: statuses("Нужно узнать", "Ищу ответ", "Есть ответ"),
    fields: [{ key: "answer", label: "Ответ", type: "textarea" }],
  },
  {
    id: "medicine", photo: true, name: "Лекарства и витамины", hint: "Дозировка, время, курс", icon: "pill",
    prompt: "Название",
    statuses: statuses("Планирую принимать", "Принимаю", "Курс окончен"),
    fields: [
      { key: "dose", label: "Дозировка", type: "text", placeholder: "1 таблетка" },
      { key: "time", label: "Время приёма", type: "time" },
      { key: "course", label: "Курс", type: "text", placeholder: "30 дней" },
    ],
  },
  {
    id: "learning", name: "Обучение и навыки", hint: "Прогресс в процентах", icon: "graduation",
    prompt: "Что изучаем?",
    statuses: statuses("Планирую изучить", "Изучаю", "Изучено"), fields: [link, { key: "progress", label: "Прогресс", type: "progress" }],
  },
  {
    id: "sport", name: "Спорт", hint: "Подходы, повторы, вес", icon: "dumbbell",
    prompt: "Упражнение", doneLabel: "Сделано",
    fields: [
      { key: "sets", label: "Подходы", type: "number" },
      { key: "reps", label: "Повторы", type: "number" },
      { key: "weight", label: "Вес", type: "number", suffix: "кг" },
    ],
  },
  {
    id: "colors", name: "Сочетания цветов", hint: "Палитры и коды HEX", icon: "palette",
    prompt: "Название палитры", fields: [{ key: "palette", label: "Цвета", type: "palette" }],
  },
  {
    id: "hotkeys", name: "Сочетания клавиш", hint: "Программа и действие", icon: "keyboard",
    prompt: "Что делает сочетание?",
    fields: [
      { key: "keys", label: "Клавиши", type: "text", placeholder: "Ctrl + Shift + V" },
      { key: "app", label: "Программа", type: "text" },
    ],
  },
  {
    id: "games", photo: true, name: "Игры и приложения", hint: "Платформа и оценка", icon: "gamepad",
    prompt: "Название",
    statuses: statuses("Планирую попробовать", "Пользуюсь", "Завершено"),
    fields: [
      { key: "platform", label: "Платформа", type: "text" },
      rating,
      link,
    ],
  },
  {
    id: "beauty", photo: true, name: "Косметика и уход", hint: "Бренд, срок годности", icon: "sparkles",
    prompt: "Название средства",
    statuses: statuses("Планирую купить", "Пользуюсь", "Закончилось"),
    fields: [
      { key: "brand", label: "Бренд", type: "text" },
      { key: "purpose", label: "Назначение", type: "text" },
      { key: "expires", label: "Срок годности", type: "date" },
    ],
  },
];

const byId = new Map(TEMPLATES.map((t) => [t.id, t]));

export function getTemplate(id: string): Template {
  return byId.get(id) ?? byId.get("custom")!;
}

export const hasSecret = (t: Template) => t.fields.some((f) => f.type === "secret");

/** Entries without a stored status count as planned. */
export const statusOf = (data: Record<string, unknown>): StatusCode =>
  data.status === "active" || data.status === "done" ? data.status : "planned";

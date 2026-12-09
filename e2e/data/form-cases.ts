/**
 * Наборы данных для проверки форм (классы эквивалентности и граничные значения).
 * Черновик таблиц сгенерирован LLM по описанию правил валидации (раздел «Инжиниринг промптов»
 * отчёта ЛР9), затем вручную сверен с кодом `AuthForm.validate` и `EventInput` сервера:
 * лишние случаи (например, IDN-домены) удалены, ожидаемые сообщения взяты из исходников.
 */

export const EMAIL_ERROR = "Введите email в формате name@example.com";

/** Невалидные email — по одному представителю на класс эквивалентности. */
export const invalidEmails = [
  { value: "student", why: "нет символа @" },
  { value: "student@", why: "нет домена" },
  { value: "student@bsu", why: "нет зоны верхнего уровня" },
  { value: "student@bsu.b", why: "зона из одной буквы (граница: минимум 2)" },
  { value: "stu dent@bsu.by", why: "пробел внутри адреса" },
] as const;

export const PASSWORD_SHORT = "Минимум 8 символов";
export const PASSWORD_WEAK = "Добавьте хотя бы одну букву и одну цифру";

/** Пароль при регистрации: граница длины 8 и состав (буквы + цифры). */
export const passwordCases = [
  { value: "abc1234", error: PASSWORD_SHORT, why: "7 символов — на 1 меньше границы" },
  { value: "abcd1234", error: null, why: "ровно 8 символов — граница, валидно" },
  { value: "abcdefgh", error: PASSWORD_WEAK, why: "8 символов без цифр" },
  { value: "12345678", error: PASSWORD_WEAK, why: "8 символов без букв" },
  { value: "пароль2026", error: null, why: "кириллица + цифры — валидно" },
] as const;

/** Имя: после trim() минимум 2 символа. */
export const nameCases = [
  { value: "Я", error: "Укажите имя и фамилию", why: "1 символ — ниже границы" },
  { value: "  Я  ", error: "Укажите имя и фамилию", why: "1 символ с пробелами (trim)" },
  { value: "Ян", error: null, why: "2 символа — граница, валидно" },
] as const;

/** Форма мероприятия: вместимость (1…5000 и не больше площадки «ауд. 512» на 100 мест). */
export const capacityCases = [
  { value: "0", error: "Целое число больше нуля", why: "ниже нижней границы" },
  { value: "-5", error: "Целое число больше нуля", why: "отрицательное" },
  { value: "2.5", error: "Целое число больше нуля", why: "дробное" },
] as const;

/** Адрес страницы (slug): латиница, цифры, дефис, ≥ 3 символов. */
export const slugCases = [
  { value: "ab", why: "2 символа — ниже границы" },
  { value: "Митап-2027", why: "кириллица и заглавные" },
  { value: "meetup_2027", why: "подчёркивание" },
] as const;

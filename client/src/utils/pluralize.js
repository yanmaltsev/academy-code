/**
* Проверяет, является ли число целым
* @param {number} number - число для проверки
* @returns {boolean} - true если число целое
*/

const isInteger = (number) => {
    return Number.isInteger(number);
};

/**
* Функция для склонения слов в зависимости от числа
* @param {number} number - число
* @param {string[]} titles - массив склонений [для 1, для 2-4, для 5+]
* @returns {string} - правильное склонение
*/

export const pluralize = (number, titles) => {
    if (!isInteger(number)) {
        return titles[1];
    }
    
    const cases = [2, 0, 1, 1, 1, 2];
    return titles[
        number % 100 > 4 && number % 100 < 20
        ? 2
        : cases[number % 10 < 5 ? number % 10 : 5]
    ];
};

// Специализированные функции для конкретных слов
export const getHoursText = (hours) => {
    return pluralize(hours, ['час', 'часа', 'часов']);
};

export const getLessonsText = (lessons) => {
    return pluralize(lessons, ['урок', 'урока', 'уроков']);
};

export const getMinutesText = (minutes) => {
    return pluralize(minutes, ['минута', 'минуты', 'минут']);
};

export const getQuestionsText = (questions) => {
    return pluralize(questions, ['вопрос', 'вопроса', 'вопросов']);
};

export const getPointsText = (points) => {
    return pluralize(points, ['балл', 'балла', 'баллов']);
};
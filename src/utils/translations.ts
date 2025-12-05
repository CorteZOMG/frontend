/**
 * Ukrainian translations for all UI elements
 */

export const translations = {
    // Property status
    propertyStatus: {
        available: 'Доступний',
        sold: 'Продано',
        rented: 'Орендовано'
    },

    // Property types
    propertyType: {
        apartment: 'Квартира',
        house: 'Будинок',
        commercial: 'Комерційна',
        land: 'Земля'
    },

    // Client types
    clientType: {
        buyer: 'Покупець',
        seller: 'Продавець'
    },

    // Deal status
    dealStatus: {
        pending: 'Очікує',
        active: 'Активна',
        completed: 'Завершена',
        cancelled: 'Скасована'
    },

    // Viewing status
    viewingStatus: {
        scheduled: 'Заплановано',
        completed: 'Завершено',
        cancelled: 'Скасовано'
    },

    // Common labels
    common: {
        add: 'Додати',
        edit: 'Редагувати',
        delete: 'Видалити',
        save: 'Зберегти',
        cancel: 'Скасувати',
        close: 'Закрити',
        search: 'Пошук',
        filter: 'Фільтр',
        export: 'Експорт',
        exportExcel: 'Експорт в Excel',
        exportWord: 'Експорт в Word',
        exportContract: 'Експорт договору',
        loading: 'Завантаження...',
        noData: 'Немає даних',
        actions: 'Дії',
        details: 'Деталі',
        total: 'Всього',
        price: 'Ціна',
        date: 'Дата',
        status: 'Статус',
        type: 'Тип',
        name: 'Ім\'я',
        phone: 'Телефон',
        email: 'Email',
        address: 'Адреса',
        area: 'Площа',
        description: 'Опис',
        agent: 'Агент',
        client: 'Клієнт',
        property: 'Об\'єкт',
        deal: 'Угода',
        viewing: 'Перегляд',
        statistics: 'Статистика',
        reports: 'Звіти',
        analytics: 'Аналітика'
    },

    // Form labels
    form: {
        required: 'Обов\'язкове поле',
        invalidEmail: 'Невірний email',
        invalidPhone: 'Невірний телефон',
        min: 'Мінімум',
        max: 'Максимум',
        from: 'Від',
        to: 'До',
        selectOption: 'Оберіть опцію'
    },

    // Messages
    messages: {
        success: 'Успішно',
        error: 'Помилка',
        deleted: 'Видалено',
        created: 'Створено',
        updated: 'Оновлено',
        confirmDelete: 'Підтвердіть видалення'
    }
};

// Helper functions
export const translatePropertyType = (type: string): string => {
    return translations.propertyType[type as keyof typeof translations.propertyType] || type;
};

export const translatePropertyStatus = (status: string): string => {
    return translations.propertyStatus[status as keyof typeof translations.propertyStatus] || status;
};

export const translateClientType = (type: string): string => {
    return translations.clientType[type as keyof typeof translations.clientType] || type;
};

export const translateDealStatus = (status: string): string => {
    return translations.dealStatus[status as keyof typeof translations.dealStatus] || status;
};

export const translateViewingStatus = (status: string): string => {
    return translations.viewingStatus[status as keyof typeof translations.viewingStatus] || status;
};

export default translations;

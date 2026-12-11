'use strict';

/* ============ ФАЙЛ ДАННЫХ ============
   Тема: система учёта для бухгалтерии.
   3 сущности, у каждой минимум 8 полей:
   id, название, описание, статус, дата (ISO 8601),
   вложенный массив или объект, плюс другие поля.
   Вложенные поля: tags (массив) и contacts (объект). */

const ACCOUNTS = [
  { id: 'acc-01', code: '40817810', name: 'Расчётный счёт ООО «Ромашка»', description: 'Основной счёт для расчётов с поставщиками и покупателями', bank: 'Сбербанк', status: 'активен', openedAt: '2023-03-14', balance: 1245000, currency: 'RUB', owner: 'Смирнова А. И.', tags: ['основной'] },
  { id: 'acc-02', code: '40802810', name: 'Валютный счёт (USD)', description: 'Расчёты с зарубежными поставщиками в долларах', bank: 'ВТБ', status: 'активен', openedAt: '2023-05-02', balance: 15000, currency: 'USD', owner: 'Смирнова А. И.', tags: ['валютный'] },
  { id: 'acc-03', code: '42305810', name: 'Депозит «Резерв»', description: 'Срочный вклад на 12 месяцев под 16%', bank: 'Альфа-Банк', status: 'активен', openedAt: '2024-01-15', balance: 500000, currency: 'RUB', owner: 'Козлов П. П.', tags: ['депозит'] },
  { id: 'acc-04', code: '40817810', name: 'Карточный счёт Иванова Д. С.', description: 'Подотчётные расходы сотрудника', bank: 'Т-Банк', status: 'активен', openedAt: '2024-02-10', balance: 45320.75, currency: 'RUB', owner: 'Иванов Д. С.', tags: ['карточный'] },
  { id: 'acc-05', code: '47409810', name: 'Ссудный счёт (кредит)', description: 'Кредитная линия на покупку станков', bank: 'Сбербанк', status: 'активен', openedAt: '2024-06-01', balance: -850000, currency: 'RUB', owner: 'Козлов П. П.', tags: ['кредит'] },
  { id: 'acc-06', code: '40802810', name: 'Валютный счёт (EUR)', description: 'Расчёты с европейскими партнёрами в евро', bank: 'ВТБ', status: 'активен', openedAt: '2024-04-20', balance: 8000, currency: 'EUR', owner: 'Смирнова А. И.', tags: ['валютный'] },
  { id: 'acc-07', code: '40817810', name: 'Расчётный счёт ИП Петровой', description: 'Счёт отдельного подразделения', bank: 'Т-Банк', status: 'активен', openedAt: '2022-11-08', balance: 210000, currency: 'RUB', owner: 'Петрова М. В.', tags: ['ип'] },
  { id: 'acc-08', code: '40817810', name: 'Счёт маркетинговых расходов', description: 'Оплата рекламы и продвижения', bank: 'Альфа-Банк', status: 'активен', openedAt: '2024-07-11', balance: 96000, currency: 'RUB', owner: 'Орлова Е. С.', tags: ['маркетинг'] },
  { id: 'acc-09', code: '40817810', name: 'Зарплатный проект', description: 'Выплата зарплаты сотрудникам', bank: 'Сбербанк', status: 'активен', openedAt: '2023-09-01', balance: 380000, currency: 'RUB', owner: 'Иванов Д. С.', tags: ['зарплата'] },
  { id: 'acc-10', code: '20202', name: 'Касса организации', description: 'Наличные средства организации', bank: 'Касса (без банка)', status: 'активен', openedAt: '2022-06-30', balance: 52000, currency: 'RUB', owner: 'Петрова М. В.', tags: ['касса'] },
  { id: 'acc-11', code: '40817810', name: 'Счёт ООО «Клевер»', description: 'Открыт для нового клиента, документы на проверке', bank: 'Т-Банк', status: 'заморожен', openedAt: '2025-01-20', balance: 0, currency: 'RUB', owner: 'Орлова Е. С.', tags: ['новый'] },
  { id: 'acc-12', code: '42305810', name: 'Депозит «Праздничный»', description: 'Вклад закрыт по окончании срока', bank: 'Альфа-Банк', status: 'закрыт', openedAt: '2023-08-15', balance: 0, currency: 'RUB', owner: 'Козлов П. П.', tags: ['архив'] },
  { id: 'acc-13', code: '40803810', name: 'Счёт в юанях', description: 'Расчёты с поставщиками из Китая', bank: 'Сбербанк', status: 'активен', openedAt: '2024-10-05', balance: 200000, currency: 'CNY', owner: 'Смирнова А. И.', tags: ['валютный'] },
  { id: 'acc-14', code: '40817810', name: 'Счёт для налогов', description: 'Резерв под уплату налогов и взносов', bank: 'Сбербанк', status: 'активен', openedAt: '2023-03-14', balance: 175000, currency: 'RUB', owner: 'Петрова М. В.', tags: ['налоги'] },
  { id: 'acc-15', code: '40817810', name: 'Счёт ООО «Лукоморье»', description: 'Остановлен по решению службы безопасности', bank: 'ВТБ', status: 'заморожен', openedAt: '2025-02-03', balance: 12000, currency: 'RUB', owner: 'Орлова Е. С.', tags: ['стоп-лист'] }
];

const COUNTERPARTIES = [
  { id: 'c-01', name: 'ООО «Ромашка»', description: 'Постоянный клиент, оптовые поставки', inn: '7701234567', city: 'Москва', manager: 'Орлова Е. С.', status: 'активен', registeredAt: '2019-04-12', contacts: { phone: '+7 495 111-22-33', email: 'info@romashka.ru' }, tags: ['клиент'] },
  { id: 'c-02', name: 'ИП Петрова М. В.', description: 'Поставщик канцелярских товаров', inn: '7702345678', city: 'Москва', manager: 'Иванов Д. С.', status: 'активен', registeredAt: '2020-06-01', contacts: { phone: '+7 495 222-33-44', email: 'petrova@mail.ru' }, tags: ['поставщик'] },
  { id: 'c-03', name: 'ООО «Клевер»', description: 'Новый поставщик мебели, договор на согласовании', inn: '5001122334', city: 'Казань', manager: 'Орлова Е. С.', status: 'на проверке', registeredAt: '2025-01-10', contacts: { phone: '+7 843 555-10-10', email: 'sale@klever.ru' }, tags: ['поставщик', 'новый'] },
  { id: 'c-04', name: 'АО «Северсталь-Ресурс»', description: 'Поставщик металлопроката для производства', inn: '7703456789', city: 'Череповец', manager: 'Козлов П. П.', status: 'активен', registeredAt: '2018-02-20', contacts: { phone: '+7 8202 30-40-50', email: 'zakup@sevres.ru' }, tags: ['поставщик'] },
  { id: 'c-05', name: 'ООО «Ипотека Плюс»', description: 'Заёмщик с просроченной задолженностью', inn: '7704567890', city: 'Тула', manager: 'Козлов П. П.', status: 'заблокирован', registeredAt: '2021-03-30', contacts: { phone: '+7 4872 11-22-33', email: 'office@ipoteka.ru' }, tags: ['заёмщик', 'долг'] },
  { id: 'c-06', name: 'ИП Козлов А. А.', description: 'Курьерские услуги и доставка документов', inn: '7705678901', city: 'Москва', manager: 'Петрова М. В.', status: 'активен', registeredAt: '2022-09-14', contacts: { phone: '+7 916 555-66-77', email: 'k-a@yandex.ru' }, tags: ['услуги'] },
  { id: 'c-07', name: 'ООО «ТехноДом»', description: 'ИТ-подрядчик: сопровождение 1С и серверов', inn: '7706789012', city: 'Санкт-Петербург', manager: 'Иванов Д. С.', status: 'активен', registeredAt: '2020-11-05', contacts: { phone: '+7 812 400-11-22', email: 'help@technodom.ru' }, tags: ['подрядчик'] },
  { id: 'c-08', name: 'ООО «Лукоморье»', description: 'Оптовый покупатель, реквизиты перепроверяются', inn: '6601122334', city: 'Екатеринбург', manager: 'Орлова Е. С.', status: 'на проверке', registeredAt: '2025-02-03', contacts: { phone: '+7 343 210-30-40', email: 'sales@lukomorye.ru' }, tags: ['клиент', 'новый'] },
  { id: 'c-09', name: 'АО «Агроторг»', description: 'Поставщик продуктов для корпоративной столовой', inn: '2311234567', city: 'Краснодар', manager: 'Петрова М. В.', status: 'активен', registeredAt: '2019-08-22', contacts: { phone: '+7 861 200-30-40', email: 'torg@agro.ru' }, tags: ['поставщик'] },
  { id: 'c-10', name: 'ООО «СтройМир»', description: 'Подрядчик по ремонту офиса, этап 2 из 3', inn: '7707890123', city: 'Москва', manager: 'Козлов П. П.', status: 'активен', registeredAt: '2023-05-17', contacts: { phone: '+7 495 300-40-50', email: 'stroy@mir.ru' }, tags: ['подрядчик'] },
  { id: 'c-11', name: 'ИП Сидоров В. В.', description: 'Клининговые услуги раз в месяц', inn: '7708901234', city: 'Москва', manager: 'Петрова М. В.', status: 'активен', registeredAt: '2021-07-09', contacts: { phone: '+7 903 777-88-99', email: 'clean@mail.ru' }, tags: ['услуги'] },
  { id: 'c-12', name: 'ООО «ФинансКонсалт»', description: 'Аудиторская компания, годовой аудит', inn: '7709012345', city: 'Москва', manager: 'Смирнова А. И.', status: 'активен', registeredAt: '2018-10-01', contacts: { phone: '+7 495 510-60-70', email: 'audit@finc.ru' }, tags: ['аудит'] },
  { id: 'c-13', name: 'ООО «СпортПульс»', description: 'Аренда зала для тренировок, долг 3 месяца', inn: '7710123456', city: 'Москва', manager: 'Орлова Е. С.', status: 'заблокирован', registeredAt: '2022-01-25', contacts: { phone: '+7 495 600-70-80', email: 'hi@pulse.ru' }, tags: ['аренда', 'долг'] },
  { id: 'c-14', name: 'АО «ТрансЛогистик»', description: 'Грузоперевозки по Москве и области', inn: '7711234567', city: 'Москва', manager: 'Козлов П. П.', status: 'активен', registeredAt: '2020-03-11', contacts: { phone: '+7 495 700-80-90', email: 'logistic@translo.ru' }, tags: ['логистика'] },
  { id: 'c-15', name: 'ООО «ЮрКлюч»', description: 'Юридическое сопровождение договоров', inn: '7712345678', city: 'Москва', manager: 'Смирнова А. И.', status: 'активен', registeredAt: '2021-11-28', contacts: { phone: '+7 495 800-90-10', email: 'law@urk.ru' }, tags: ['услуги'] }
];

const TRANSACTIONS = [
  { id: 't-01', title: 'Оплата по счёту №145', description: 'Частичная оплата металлопроката АО «Северсталь-Ресурс»', amount: 340000, debit: '51', credit: '60', status: 'проведена', date: '2026-11-28', accountant: 'Петрова М. В.', tags: ['закупки'] },
  { id: 't-02', title: 'Поступление от ООО «Ромашка»', description: 'Оплата за партию товара по счёту №201', amount: 512000, debit: '51', credit: '62', status: 'проведена', date: '2026-11-25', accountant: 'Петрова М. В.', tags: ['продажи'] },
  { id: 't-03', title: 'Выплата зарплаты за ноябрь', description: 'Зарплатный проект, ведомость №28', amount: 1250000, debit: '70', credit: '51', status: 'проведена', date: '2026-11-05', accountant: 'Иванов Д. С.', tags: ['зарплата'] },
  { id: 't-04', title: 'Уплата НДС за 3 квартал', description: 'Платёжное поручение №88 по декларации', amount: 348000, debit: '68', credit: '51', status: 'проведена', date: '2026-11-20', accountant: 'Петрова М. В.', tags: ['налоги'] },
  { id: 't-05', title: 'Оплата аренды офиса за декабрь', description: 'Договор аренды №7, счёт от арендодателя', amount: 180000, debit: '44', credit: '51', status: 'в обработке', date: '2026-12-01', accountant: 'Орлова Е. С.', tags: ['аренда'] },
  { id: 't-06', title: 'Покупка оргтехники', description: 'Два ноутбука, накладная №77', amount: 196000, debit: '08', credit: '51', status: 'проведена', date: '2026-11-18', accountant: 'Иванов Д. С.', tags: ['инвестиции'] },
  { id: 't-07', title: 'Возврат ошибочного платежа', description: 'Двойная оплата счёта №98, платёж отменён', amount: 25000, debit: '51', credit: '62', status: 'отменена', date: '2026-11-15', accountant: 'Петрова М. В.', tags: ['ошибка'] },
  { id: 't-08', title: 'Оплата подрядчику ООО «СтройМир»', description: 'Этап 2 ремонта офиса, акт КС-2 подписан', amount: 540000, debit: '20', credit: '60', status: 'в обработке', date: '2026-12-03', accountant: 'Козлов П. П.', tags: ['ремонт'] },
  { id: 't-09', title: 'Комиссия банка за РКО', description: 'Тариф «Бизнес» за ноябрь', amount: 4900, debit: '91', credit: '51', status: 'проведена', date: '2026-11-30', accountant: 'Орлова Е. С.', tags: ['банк'] },
  { id: 't-10', title: 'Предоплата от ООО «Лукоморье»', description: 'Ожидает подтверждения службы безопасности', amount: 96000, debit: '51', credit: '62', status: 'в обработке', date: '2026-12-04', accountant: 'Орлова Е. С.', tags: ['продажи'] },
  { id: 't-11', title: 'Оплата ООО «ТехноДом»', description: 'Абонентское обслуживание 1С за декабрь', amount: 275000, debit: '26', credit: '60', status: 'проведена', date: '2026-11-22', accountant: 'Иванов Д. С.', tags: ['ит'] },
  { id: 't-12', title: 'Перевод на депозит «Резерв»', description: 'Размещение свободных средств на 12 месяцев', amount: 500000, debit: '55', credit: '51', status: 'проведена', date: '2026-11-10', accountant: 'Козлов П. П.', tags: ['депозит'] },
  { id: 't-13', title: 'Уплата страховых взносов', description: 'Взносы за сотрудников за ноябрь', amount: 412000, debit: '69', credit: '51', status: 'проведена', date: '2026-11-15', accountant: 'Петрова М. В.', tags: ['взносы'] },
  { id: 't-14', title: 'Возврат от поставщика по браку', description: 'Рекламационный акт №5, бракованная партия', amount: 61000, debit: '51', credit: '60', status: 'проведена', date: '2026-11-27', accountant: 'Козлов П. П.', tags: ['возврат'] },
  { id: 't-15', title: 'Конвертация рубль → доллар', description: 'Покупка валюты для оплаты импорта', amount: 300000, debit: '52', credit: '51', status: 'в обработке', date: '2026-12-05', accountant: 'Смирнова А. И.', tags: ['валюта'] }
];

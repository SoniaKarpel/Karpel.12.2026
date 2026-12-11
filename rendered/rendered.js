'use strict';

/* ============ ФАЙЛ РЕНДЕРЕРА ============
   Все функции чистые: принимают данные и
   ВОЗВРАЩАЮТ готовый DOM-элемент.
   innerHTML не используется нигде. */

const MONEY = new Intl.NumberFormat('ru-RU'); //Это создание «форматировщика чисел» для русского языка.

// Помощник: создать элемент с классом и текстом
function el(tag, cls, text)  { 
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

// Прочитать вложенное поле по пути 'contacts.email'
function getPath(obj, path) {
  return path.split('.').reduce(function (o, k) { return o ? o[k] : ''; }, obj);
}

// Дата из ISO в формат дд.мм.гггг + тег time с datetime
function makeTime(iso) {
  const p = String(iso).split('-');
  const t = el('time', '', p[2] + '.' + p[1] + '.' + p[0]);
  t.setAttribute('datetime', iso);
  return t;
}

// Цветной бейдж статуса
function makeBadge(status) {
  const map = {
    'активен': 'badge--ok', 'проведена': 'badge--ok',
    'на проверке': 'badge--info', 'в обработке': 'badge--info',
    'заморожен': 'badge--warn',
    'закрыт': 'badge--muted', 'заблокирован': 'badge--bad', 'отменена': 'badge--bad'
  };
  return el('span', 'badge ' + (map[status] || 'badge--muted'), status);
}

// Список тегов записи
function makeTags(tags) {
  const ul = el('ul', 'tags');
  (tags || []).forEach(function (t) { ul.appendChild(el('li', 'tag', '# ' + t)); });
  return ul;
}

/* Настройки отображения каждой сущности */
const SCHEMA = {
  accounts: {
    listName: 'Счета', titleKey: 'name', dateKey: 'openedAt',
    dateLabel: 'Дата открытия', ownerKey: 'owner',
    statuses: ['активен', 'заморожен', 'закрыт'],
    fields: [['code', 'Код счёта'], ['bank', 'Банк'], ['balance', 'Баланс', true], ['currency', 'Валюта']]
  },
  counterparties: {
    listName: 'Контрагенты', titleKey: 'name', dateKey: 'registeredAt',
    dateLabel: 'Дата регистрации', ownerKey: 'manager',
    statuses: ['активен', 'на проверке', 'заблокирован'],
    fields: [['inn', 'ИНН'], ['city', 'Город'], ['contacts.phone', 'Телефон']]
  },
  transactions: {
    listName: 'Проводки', titleKey: 'title', dateKey: 'date',
    dateLabel: 'Дата проводки', ownerKey: 'accountant',
    statuses: ['проведена', 'в обработке', 'отменена'],
    fields: [['debit', 'Дебет'], ['credit', 'Кредит'], ['amount', 'Сумма', true], ['currency', 'Валюта']]
  }
};

/* ---------- Карточка (2.1) ---------- */

function renderCard(item, entityKey) {
  const s = SCHEMA[entityKey];

  const card = el('article', 'card');
  card.dataset.id = item.id;
  card.tabIndex = 0;

  // Заголовочная часть: ID, заголовок, статус-бейдж
  const head = el('header', 'card__head');
  head.appendChild(el('span', 'card__id', item.id));
  head.appendChild(el('h3', 'card__title', item[s.titleKey]));
  head.appendChild(makeBadge(item.status));
  card.appendChild(head);

  // Основная часть: описание + ключевые поля
  card.appendChild(el('p', 'card__desc', item.description));
  const dl = el('dl', 'card__fields');
  s.fields.forEach(function (f) {
    dl.appendChild(el('dt', '', f[1]));
    let value = getPath(item, f[0]);
    if (f[2]) value = MONEY.format(value) + ' ' + (item.currency || '');
    dl.appendChild(el('dd', '', value));
  });
  card.appendChild(dl);

  // Мета-информация: дата, ответственный, теги
  const meta = el('footer', 'card__meta');
  meta.appendChild(makeTime(item[s.dateKey]));
  meta.appendChild(el('span', '', item[s.ownerKey]));
  meta.appendChild(makeTags(item.tags));
  card.appendChild(meta);

  return card;
}

/* ---------- Таблица (2.2) ---------- */

function renderTable(items, entityKey, sortKey, sortDir) {
  const s = SCHEMA[entityKey];

  const wrap = el('section', 'table-wrap');
  const table = el('table');
  table.appendChild(el('caption', '', s.listName + ' — записей: ' + items.length));

  // Шапка: th с scope, сортируемые колонки — кнопки со стрелкой
  const columns = [
    { key: s.titleKey, label: 'Название', sort: true },
    { key: 'status', label: 'Статус', sort: false },
    { key: s.dateKey, label: s.dateLabel, sort: true },
    { key: s.ownerKey, label: 'Ответственный', sort: false }
  ];

  const thead = el('thead');
  const headRow = el('tr');
  const thId = el('th', '', 'ID');
  thId.setAttribute('scope', 'col');
  headRow.appendChild(thId);

  columns.forEach(function (c) {
    const th = el('th');
    th.setAttribute('scope', 'col');
    if (c.sort) {
      const btn = el('button', 'th__btn', c.label);
      btn.type = 'button';
      btn.dataset.key = c.key;
      if (sortKey === c.key) {
        th.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : 'descending');
      }
      th.appendChild(btn);
    } else {
      th.textContent = c.label;
    }
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  // Тело: у каждой ячейки data-label для мобильного вида
  const tbody = el('tbody');
  items.forEach(function (item) {
    const tr = el('tr');
    tr.dataset.id = item.id;
    tr.tabIndex = 0;

    const th = el('th', '', item.id);
    th.setAttribute('scope', 'row');
    th.dataset.label = 'ID';
    tr.appendChild(th);

    const tdName = el('td', '', item[s.titleKey]);
    tdName.dataset.label = 'Название';
    tr.appendChild(tdName);

    const tdStatus = el('td');
    tdStatus.dataset.label = 'Статус';
    tdStatus.appendChild(makeBadge(item.status));
    tr.appendChild(tdStatus);

    const tdDate = el('td');
    tdDate.dataset.label = s.dateLabel;
    tdDate.appendChild(makeTime(item[s.dateKey]));
    tr.appendChild(tdDate);

    const tdOwner = el('td', '', item[s.ownerKey]);
    tdOwner.dataset.label = 'Ответственный';
    tr.appendChild(tdOwner);

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  wrap.appendChild(table);
  return wrap;
}

/* ---------- Пустое состояние (5.4) ---------- */

function renderEmpty() {
  const box = el('section', 'empty');
  const icon = el('p', 'empty__icon', '🗂️');
  icon.setAttribute('aria-hidden', 'true');
  box.appendChild(icon);
  box.appendChild(el('p', '', 'Ничего не найдено. Измените поиск или фильтры.'));
  return box;
}

/* ---------- Skeleton-загрузка (5.4) ---------- */

function renderSkeleton() {
  const box = el('section');
  for (let i = 0; i < 4; i++) {
    const line1 = el('span', 'skeleton__line');
    const line2 = el('span', 'skeleton__line');
    const line3 = el('span', 'skeleton__line');
    line1.style.width = '55%';
    line3.style.width = '40%';
    const skel = el('article', 'skeleton');
    skel.append(line1, line2, line3);
    skel.setAttribute('aria-hidden', 'true');
    box.appendChild(skel);
  }
  return box;
}

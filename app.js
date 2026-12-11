'use strict';

/* ============ ГЛАВНЫЙ ФАЙЛ ПРИЛОЖЕНИЯ ============ */

const DATA = { accounts: ACCOUNTS, counterparties: COUNTERPARTIES, transactions: TRANSACTIONS };

// Состояние приложения
const state = {
  entity: 'accounts',   // какой раздел открыт
  search: '',
  statuses: new Set(),  // включённые статусы
  view: 'table',        // вид: таблица или карточки
  sortKey: '', sortDir: 'desc',
  editingId: null
};

// Ссылки на элементы страницы
const $ = function (id) { return document.getElementById(id); };
const list = $('outletList');
const counter = $('counterValue');
const search = $('search');
const statusGroup = $('statusGroup');
const sortBtn = $('sortBtn');
const sortMenu = $('sortMenu');
const modal = $('modal');
const form = $('entityForm');
const burger = $('burger');
const sidebar = $('sidebar');
const overlay = $('overlay');
const themeSelect = $('themeSelect');
const picker = $('accentPicker');
const toastsBox = $('toasts');
const navLinks = Array.from(document.querySelectorAll('.nav__link'));
const viewRadios = Array.from(document.querySelectorAll('input[name="view"]'));

/* ---------- Фильтрация, поиск, сортировка ---------- */

function getFiltered() {
  const s = SCHEMA[state.entity];
  let items = DATA[state.entity].slice(); // копия, чтобы не менять оригинал

  // поиск по названию и описанию
  const q = state.search.trim().toLowerCase();
  if (q) {
    items = items.filter(function (i) {
      return (i[s.titleKey] + ' ' + i.description).toLowerCase().includes(q);
    });
  }

  // фильтр по статусам (чекбоксы)
  items = items.filter(function (i) { return state.statuses.has(i.status); });

  // сортировка
  items.sort(function (a, b) {
    const r = String(a[s.titleKey === state.sortKey ? s.titleKey : s.dateKey])
      .localeCompare(String(b[s.titleKey === state.sortKey ? s.titleKey : s.dateKey]), 'ru');
    return state.sortDir === 'asc' ? r : -r;
  });

  return items;
}

/* ---------- Анимация счётчика (5.4) ---------- */

let shownCount = 0, counterTimer = null;
function animateCounter(target) {
  clearInterval(counterTimer);
  counterTimer = setInterval(function () {
    if (shownCount < target) shownCount++;
    else if (shownCount > target) shownCount--;
    counter.textContent = shownCount;
    if (shownCount === target) clearInterval(counterTimer);
  }, 30);
}

/* ---------- Главный рендер ---------- */

function render() {
  const items = getFiltered();
  list.textContent = ''; // очищаем контейнер без innerHTML

  if (items.length === 0) {
    list.appendChild(renderEmpty());
  } else if (state.view === 'table') {
    list.appendChild(renderTable(items, state.entity, state.sortKey, state.sortDir));
  } else {
    const ul = el('ul', 'cards');
    items.forEach(function (item) {
      const li = el('li');
      li.appendChild(renderCard(item, state.entity));
      ul.appendChild(li);
    });
    list.appendChild(ul);
  }

  animateCounter(items.length);
}

/* ---------- Чекбоксы статусов (кастомные) ---------- */

function buildStatusChecks() {
  statusGroup.textContent = '';
  SCHEMA[state.entity].statuses.forEach(function (st) {
    const label = el('label', 'check');
    const input = el('input');
    input.type = 'checkbox';
    input.value = st;
    input.checked = true;
    label.appendChild(input);
    label.appendChild(document.createTextNode(st));
    statusGroup.appendChild(label);
  });
  state.statuses = new Set(SCHEMA[state.entity].statuses);
}

/* ---------- Модальное окно (2.5) ---------- */

let lastFocused = null;

function openModal(item) {
  const s = SCHEMA[state.entity];
  state.editingId = item ? item.id : null;

  $('modalTitle').textContent = item ? s.listName + ': ' + item[s.titleKey] : 'Новая запись';

  // заполняем поля формы
  $('fTitle').value = item ? item[s.titleKey] : '';
  $('fDate').value = item ? item[s.dateKey] : new Date().toISOString().slice(0, 10);
  $('fDesc').value = item ? item.description : '';
  $('fEmail').value = (item && getPath(item, 'contacts.email')) || '';
  $('fEmail').parentElement.hidden = state.entity !== 'counterparties';

  // список статусов для выбранной сущности
  const sel = $('fStatus');
  sel.textContent = '';
  s.statuses.forEach(function (st) {
    const opt = el('option', '', st);
    if (item && item.status === st) opt.selected = true;
    sel.appendChild(opt);
  });

  $('modalDelete').hidden = !item;
  clearErrors();

  lastFocused = document.activeElement;   // запоминаем фокус
  modal.hidden = false;
  document.body.classList.add('no-scroll'); // блокируем скролл страницы
  $('fTitle').focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove('no-scroll');
  state.editingId = null;
  if (lastFocused) lastFocused.focus();   // возвращаем фокус
}

$('modalClose').addEventListener('click', closeModal);
$('modalCancel').addEventListener('click', closeModal);
modal.addEventListener('click', function (e) {
  if (e.target === modal) closeModal();   // клик по затемнённому фону
});

/* ---------- Валидация формы (5.3) ---------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const formFields = [$('fTitle'), $('fEmail'), $('fDate'), $('fDesc')];

function getError(input) {
  const v = input.value.trim();
  if (input.id === 'fTitle') {
    if (!v) return 'Укажите название';
    if (v.length < 3) return 'Минимум 3 символа';
    if (v.length > 80) return 'Не больше 80 символов';
  }
  if (input.id === 'fEmail' && v && !EMAIL_RE.test(v)) return 'Формат: name@example.com';
  if (input.id === 'fDate' && !v) return 'Укажите дату';
  if (input.id === 'fDesc') {
    if (!v) return 'Добавьте описание';
    if (v.length < 5) return 'Минимум 5 символов';
    if (v.length > 300) return 'Не больше 300 символов';
  }
  return '';
}

function validateField(input) {
  const msg = getError(input);
  const err = $(input.dataset.err);
  err.textContent = msg;
  input.classList.toggle('field--invalid', Boolean(msg));
  if (msg) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  return !msg;
}

function clearErrors() {
  formFields.forEach(function (i) {
    $(i.dataset.err).textContent = '';
    i.classList.remove('field--invalid');
    i.removeAttribute('aria-invalid');
  });
}

// валидация в реальном времени: при потере фокуса и при вводе с задержкой
formFields.forEach(function (input) {
  input.addEventListener('blur', function () { validateField(input); });
  input.addEventListener('input', function () {
    clearTimeout(input.timer);
    input.timer = setTimeout(function () { validateField(input); }, 300);
  });
});

/* ---------- Сохранение и удаление записи ---------- */

form.addEventListener('submit', function (e) {
  e.preventDefault();

  // проверяем все поля, при ошибке фокус на первое неверное
  let firstBad = null;
  formFields.forEach(function (i) {
    if (!validateField(i) && !firstBad) firstBad = i;
  });
  if (firstBad) { firstBad.focus(); return; }

  const s = SCHEMA[state.entity];
  const values = {
    title: $('fTitle').value.trim(),
    status: $('fStatus').value,
    date: $('fDate').value,
    desc: $('fDesc').value.trim(),
    email: $('fEmail').value.trim()
  };

  if (state.editingId) {
    const item = DATA[state.entity].find(function (i) { return i.id === state.editingId; });
    item[s.titleKey] = values.title;
    item.status = values.status;
    item[s.dateKey] = values.date;
    item.description = values.desc;
    if (s === SCHEMA.counterparties) item.contacts.email = values.email;
    toast('Запись обновлена');
  } else {
    // новая запись — заполняем обязательные поля сущности
    const base = { id: 'new-' + Date.now(), status: values.status, description: values.desc, tags: ['новый'] };
    if (state.entity === 'accounts') Object.assign(base, { code: '—', name: values.title, bank: '—', openedAt: values.date, balance: 0, currency: 'RUB', owner: '—' });
    if (state.entity === 'counterparties') Object.assign(base, { name: values.title, registeredAt: values.date, inn: '—', city: '—', manager: '—', contacts: { phone: '—', email: values.email } });
    if (state.entity === 'transactions') Object.assign(base, { title: values.title, date: values.date, amount: 0, debit: '—', credit: '—', currency: 'RUB', accountant: '—' });
    DATA[state.entity].push(base);
    toast('Запись добавлена');
  }

  closeModal();
  render();
});

$('modalDelete').addEventListener('click', function () {
  DATA[state.entity] = DATA[state.entity].filter(function (i) { return i.id !== state.editingId; });
  closeModal();
  render();
  toast('Запись удалена');
});

/* ---------- Клик и клавиатура по списку (делегирование, 5.4) ---------- */

list.addEventListener('click', function (e) {
  // сортировка по заголовку таблицы
  const thBtn = e.target.closest('.th__btn');
  if (thBtn) {
    if (state.sortKey === thBtn.dataset.key) {
      state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      state.sortKey = thBtn.dataset.key;
      state.sortDir = 'asc';
    }
    render();
    return;
  }
  // открытие карточки по клику на строку или карточку
  const row = e.target.closest('[data-id]');
  if (row) {
    const item = DATA[state.entity].find(function (i) { return i.id === row.dataset.id; });
    if (item) openModal(item);
  }
});

// открытие карточки с клавиатуры (Enter или пробел)
list.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const row = e.target.closest('[data-id]');
  if (row) {
    e.preventDefault();
    const item = DATA[state.entity].find(function (i) { return i.id === row.dataset.id; });
    if (item) openModal(item);
  }
});

/* ---------- Фильтры (2.4) ---------- */

statusGroup.addEventListener('change', function () {
  state.statuses = new Set();
  statusGroup.querySelectorAll('input').forEach(function (b) {
    if (b.checked) state.statuses.add(b.value);
  });
  render();
});

viewRadios.forEach(function (r) {
  r.addEventListener('change', function () { state.view = r.value; render(); });
});

search.addEventListener('input', function () {
  clearTimeout(search.timer);
  search.timer = setTimeout(function () {
    state.search = search.value;
    render();
  }, 300);
});

$('resetBtn').addEventListener('click', function () {
  search.value = '';
  state.search = '';
  buildStatusChecks();
  render();
  toast('Фильтры сброшены');
});

$('addBtn').addEventListener('click', function () { openModal(null); });

/* ---------- Dropdown-меню сортировки (5.1) ---------- */

function openDropdown() {
  sortMenu.hidden = false;
  sortBtn.setAttribute('aria-expanded', 'true');
  const first = sortMenu.querySelector('[role="menuitemradio"]');
  if (first) first.focus();
}

function closeDropdown(needFocus) {
  if (sortMenu.hidden) return;
  sortMenu.hidden = true;
  sortBtn.setAttribute('aria-expanded', 'false');
  if (needFocus) sortBtn.focus();
}

sortBtn.addEventListener('click', function () {
  if (sortMenu.hidden) openDropdown(); else closeDropdown(true);
});

sortMenu.addEventListener('click', function (e) {
  const item = e.target.closest('[role="menuitemradio"]');
  if (!item) return;
  state.sortKey = SCHEMA[state.entity][item.dataset.sort === 'title' ? 'titleKey' : 'dateKey'];
  state.sortDir = item.dataset.dir;
  sortMenu.querySelectorAll('[role="menuitemradio"]').forEach(function (i) {
    i.setAttribute('aria-checked', String(i === item));
  });
  render();
  closeDropdown(true);
  toast('Сортировка: ' + item.textContent);
});

// навигация стрелками внутри меню
sortMenu.addEventListener('keydown', function (e) {
  const items = sortMenu.querySelectorAll('[role="menuitemradio"]');
  const idx = Array.from(items).indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); items[(idx + 1) % items.length].focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); items[(idx - 1 + items.length) % items.length].focus(); }
});

// закрытие по клику вне меню
document.addEventListener('click', function (e) {
  if (!e.target.closest('.dropdown')) closeDropdown(false);
});

/* ---------- Навигация по разделам ---------- */

navLinks.forEach(function (a) {
  a.addEventListener('click', function (e) {
    e.preventDefault();
    const key = a.dataset.entity;

    navLinks.forEach(function (l) {
      if (l === a) l.setAttribute('aria-current', 'page');
      else l.removeAttribute('aria-current');
    });

    const isReports = key === 'reports';
    $('panel-lists').hidden = isReports;
    $('panel-reports').hidden = !isReports;
    $('aside-stats').hidden = isReports;

    if (!isReports && state.entity !== key) {
      state.entity = key;
      state.sortKey = '';
      state.sortDir = 'desc';
      buildStatusChecks();
      render();
    }
    if (window.innerWidth < 768) toggleSidebar(false); // на мобильном закрываем меню
  });
});

/* ---------- Бургер-меню (3.2) ---------- */

function toggleSidebar(open) {
  sidebar.classList.toggle('open', open);
  overlay.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
}

burger.addEventListener('click', function () {
  toggleSidebar(!sidebar.classList.contains('open'));
});
overlay.addEventListener('click', function () { toggleSidebar(false); });

/* ---------- Темы и акцентный цвет (4.x) ---------- */

themeSelect.value = document.documentElement.getAttribute('data-theme');
themeSelect.addEventListener('change', function () {
  document.documentElement.setAttribute('data-theme', themeSelect.value);
  localStorage.setItem('theme', themeSelect.value);
});

// слушаем системную тему, если пользователь не выбрал свою
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
  if (!localStorage.getItem('theme')) {
    const sysTheme = e.matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', sysTheme);
    themeSelect.value = sysTheme;
  }
});

// конвертация HEX → "r, g, b" для использования с прозрачностью
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16 & 255) + ', ' + (n >> 8 & 255) + ', ' + (n & 255);
}

const savedAccent = localStorage.getItem('accent');
if (savedAccent) picker.value = '#' + savedAccent.split(',').map(function (x) {
  return Number(x).toString(16).padStart(2, '0');
}).join('');

picker.addEventListener('input', function () {
  const rgb = hexToRgb(picker.value);
  document.documentElement.style.setProperty('--accent-rgb', rgb);
  localStorage.setItem('accent', rgb);
});

/* ---------- Toast-уведомления (5.1) ---------- */

function toast(message) {
  const t = el('div', 'toast', message);
  toastsBox.appendChild(t);
  setTimeout(function () { t.classList.add('toast--visible'); }, 10);
  setTimeout(function () {
    t.classList.remove('toast--visible');
    setTimeout(function () { t.remove(); }, 300);
  }, 3500);
}

/* ---------- Escape и ловушка фокуса ---------- */

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    if (!modal.hidden) closeModal();
    else if (!sortMenu.hidden) closeDropdown(true);
    else if (sidebar.classList.contains('open')) toggleSidebar(false);
    return;
  }
  // Tab не выходит за пределы открытой модалки
  if (e.key === 'Tab' && !modal.hidden) {
    const focusable = modal.querySelectorAll('button, input, select, textarea');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- Запуск: skeleton, затем данные ---------- */

function init() {
  buildStatusChecks();
  list.appendChild(renderSkeleton());
  setTimeout(function () {
    render();
    toast('Данные загружены');
  }, 900);
}

init();

const courseVisual = document.querySelector('[data-tabs="scorm"]');
const coursePicker = document.querySelector('#course-picker');
const coverPreview = document.querySelector('#scorm-preview');
const learner = document.querySelector('#learner-dialog');
const styleOptions = [
  ['illustrated', 'Иллюстрации', 'Персонаж и рабочая сцена'],
  ['editorial', 'Журнальный', 'Фото и выразительный заголовок'],
  ['business', 'Деловой', 'Спокойные цвета и акцент на тексте'],
];
const characterOptions = [
  ['trainer', 'Марина · тренер', 'Ведёт объяснение'], ['agent', 'Денис · сотрудник ПВЗ', 'Работает с заказом'],
  ['warehouse-worker', 'Амина · кладовщик', 'Показывает работу со складом'], ['none', 'Без персонажа', 'Только материал курса'],
];
const locationOptions = [
  ['pickup', 'Пункт выдачи', 'Зал для клиентов'], ['counter', 'Стойка выдачи', 'Сканер и терминал'],
  ['warehouse', 'Склад', 'Стеллажи с заказами'], ['neutral', 'Без локации', 'Нейтральный фон'],
];
const categories = {
  style: ['Стиль', styleOptions], character: ['Персонаж', characterOptions], location: ['Локация', locationOptions],
};
const courseTheme = { style: 'illustrated', character: 'trainer', location: 'pickup' };
let pickerType = 'style';
let courseVariant = 'handover';
let preparingCourse = false;

function syncCourseCover() {
  const format = document.querySelector('#course-format');
  document.querySelector('#preview-format').textContent = format.selectedOptions[0].textContent;
  coverPreview.dataset.style = courseTheme.style;
  coverPreview.dataset.scene = courseTheme.location;
  document.querySelector('#preview-style').textContent = styleOptions.find(item => item[0] === courseTheme.style)[1];
  document.querySelector('#preview-location').textContent = locationOptions.find(item => item[0] === courseTheme.location)[1];
  document.querySelector('#preview-character').textContent = characterOptions.find(item => item[0] === courseTheme.character)[1];
  document.querySelector('#preview-backdrop').dataset.art = courseTheme.location;
  const portrait = document.querySelector('#preview-portrait');
  portrait.dataset.art = courseTheme.character;
  portrait.hidden = document.querySelector('#preview-speaker').hidden = courseTheme.character === 'none';
}

function buildCoursePicker(focusValue) {
  coursePicker.replaceChildren();
  const switching = document.createElement('div');
  switching.className = 'segmented';
  switching.setAttribute('role', 'group');
  switching.setAttribute('aria-label', 'Категория оформления');
  Object.entries(categories).forEach(([key, [label]]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.category = key;
    button.setAttribute('aria-pressed', String(pickerType === key));
    button.addEventListener('click', () => { pickerType = key; buildCoursePicker(key); });
    switching.append(button);
  });
  const options = document.createElement('div');
  options.className = 'art-options';
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', categories[pickerType][0]);
  for (const [key, label, description] of categories[pickerType][1]) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'art-option';
    choice.dataset.choice = key;
    choice.setAttribute('aria-pressed', String(courseTheme[pickerType] === key));
    const image = document.createElement('span');
    image.className = 'art-tile';
    image.dataset.art = pickerType === 'style' ? 'pickup' : key;
    if (pickerType === 'style') image.dataset.sample = key;
    image.setAttribute('aria-hidden', 'true');
    const name = document.createElement('strong');
    name.textContent = label;
    choice.title = description;
    choice.append(image, name);
    choice.addEventListener('click', () => { courseTheme[pickerType] = key; syncCourseCover(); buildCoursePicker(key); });
    options.append(choice);
  }
  coursePicker.append(switching, options);
  if (focusValue) coursePicker.querySelector(`[data-choice="${focusValue}"],[data-category="${focusValue}"]`)?.focus({ preventScroll: true });
}

document.querySelector('#course-format').addEventListener('change', syncCourseCover);
document.querySelector('#course-file').addEventListener('change', event => {
  const file = event.target.files[0];
  document.querySelector('#source-filename').textContent = file?.name || 'Регламент выдачи заказов.docx';
  document.querySelector('#source-caption').textContent = file ? 'Выбран локально · содержимое не обрабатывается в демо' : 'Учебный пример · DOCX';
});
courseVisual.addEventListener('demoview', event => {
  document.querySelector('#preview-lesson').hidden = !['draft', 'export'].includes(event.detail);
});
buildCoursePicker();
syncCourseCover();

async function generateCourse(example) {
  if (preparingCourse) return;
  preparingCourse = true;
  const status = document.querySelector('#course-progress');
  const stateLabel = status.querySelector('span');
  const progress = status.querySelector('progress');
  const form = document.querySelector('#course-prompt');
  form.hidden = true;
  progress.value = 0;
  status.hidden = false;
  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 270;
  const steps = ['Готовим структуру', 'Добавляем рабочую ситуацию', 'Готовим самопроверку'];
  for (const [index, label] of steps.entries()) {
    stateLabel.textContent = label;
    await new Promise(resolve => window.setTimeout(resolve, duration));
    progress.value = index + 1;
  }
  courseVariant = example.variant || 'handover';
  for (const [name, value] of [['heading', example.heading], ['prompt', example.task]]) {
    const input = document.querySelector(`[data-preview-field="${name}"]`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  status.hidden = true;
  form.hidden = false;
  preparingCourse = false;
  if (courseVisual.querySelector('[data-pane="generate"]').hidden) return;
  switchView(courseVisual, 'draft');
  courseVisual.querySelector('button[data-view="draft"]').focus({ preventScroll: true });
}

function lessonData() {
  const value = name => document.querySelector(`[data-preview-field="${name}"]`).value.trim();
  const blocked = courseVariant === 'blocked';
  return {
    title: value('title') || 'Как выдать интернет-заказ',
    description: document.querySelector('#course-description').value.trim(),
    goal: document.querySelector('#course-goal').value.trim(),
    theme: { ...courseTheme },
    sceneTitle: value('heading') || 'Рабочая ситуация',
    task: value('prompt') || 'Что нужно сделать сотруднику?',
    options: blocked ? ['Не выдавать заказ и объяснить клиенту следующий шаг', 'Выдать заказ и обновить статус позже'] : ['Сверить номер заказа, статус и данные по регламенту', 'Передать посылку без проверки'],
    feedback: blocked ? 'Статус «В пути» не позволяет выдать заказ. Поясните, как клиент узнает о готовности.' : 'Сначала нужно сверить заказ и убедиться, что его можно выдать.',
    finish: blocked ? 'Если заказ ещё не готов, подскажите клиенту, как проверить статус. Не отмечайте выдачу.' : 'После передачи заказа отметьте выдачу в системе. Проверьте, что статус обновился.',
  };
}

let learnerStep = 0;
let currentLesson;
function renderLearner() {
  const { title, description, goal, sceneTitle, task, options, feedback, finish, theme } = currentLesson;
  const art = document.querySelector('#learner-art');
  art.hidden = learnerStep !== 0;
  art.dataset.style = theme.style;
  document.querySelector('#learner-backdrop').dataset.art = theme.location;
  const portrait = document.querySelector('#learner-portrait');
  portrait.dataset.art = theme.character;
  portrait.hidden = theme.character === 'none';
  document.querySelector('#learner-step').textContent = `Шаг ${learnerStep + 1} из 3`;
  document.querySelector('#learner-title').textContent = [title, sceneTitle, 'Закрепим результат'][learnerStep];
  document.querySelector('#learner-text').textContent = [[description, goal].filter(Boolean).join(' '), task, finish][learnerStep];
  const picks = document.querySelector('#learner-options');
  const message = document.querySelector('#learner-feedback');
  const next = document.querySelector('#learner-next');
  next.textContent = learnerStep === 2 ? 'Завершить' : 'Далее';
  next.disabled = learnerStep === 1;
  picks.replaceChildren();
  message.textContent = '';
  if (learnerStep === 1) options.forEach((text, index) => {
    const answer = document.createElement('button');
    answer.className = 'answer-row';
    answer.textContent = text;
    answer.setAttribute('aria-pressed', 'false');
    answer.addEventListener('click', () => {
      for (const button of picks.children) button.setAttribute('aria-pressed', String(button === answer));
      message.textContent = index === 0 ? `Верно. ${feedback}` : `Попробуйте ещё раз. ${feedback}`;
      next.disabled = index !== 0;
    });
    picks.append(answer);
  });
}

for (const id of ['course-run', 'course-run-export']) document.getElementById(id).addEventListener('click', () => {
  learnerStep = 0;
  currentLesson = lessonData();
  renderLearner();
  learner.showModal();
});
document.querySelector('#learner-next').addEventListener('click', () => {
  if (learnerStep === 2) { learner.close(); return; }
  learnerStep++;
  renderLearner();
});

const xml = text => String(text).replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));

function launchScorm12(data) {
  function findApi(start) {
    for (let windowRef = start, index = 0; windowRef && index < 12; index++) {
      if (windowRef.API) return windowRef.API;
      if (windowRef.parent === windowRef) break;
      windowRef = windowRef.parent;
    }
    return null;
  }
  let api;
  try { api = findApi(window) || findApi(window.opener); api?.LMSInitialize(''); } catch { api = null; }
  let step = 0;
  let finished = false;
  const byId = id => document.getElementById(id);
  const next = byId('next');
  function render() {
    byId('step').textContent = `Шаг ${step + 1} из 3`;
    byId('title').textContent = [data.title, data.sceneTitle, 'Закрепим результат'][step];
    byId('text').textContent = [[data.description, data.goal].filter(Boolean).join(' '), data.task, data.finish][step];
    byId('feedback').textContent = '';
    byId('cover').hidden = step !== 0;
    byId('options').replaceChildren();
    next.textContent = step === 2 ? 'Завершить' : 'Далее';
    next.disabled = step === 1;
    if (step === 1) data.options.forEach((text, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.onclick = () => {
        next.disabled = index !== 0;
        byId('feedback').textContent = (index === 0 ? 'Верно. ' : 'Попробуйте ещё раз. ') + data.feedback;
      };
      byId('options').append(button);
    });
  }
  function finish() {
    if (finished) return;
    finished = true;
    try { api?.LMSFinish(''); } catch { /* Local playback works without an LMS. */ }
  }
  window.addEventListener('pagehide', finish);
  next.onclick = () => {
    if (step < 2) { step++; render(); return; }
    try {
      api?.LMSSetValue('cmi.core.lesson_status', 'completed');
      api?.LMSSetValue('cmi.core.score.raw', '100');
      api?.LMSCommit('');
    } finally { finish(); }
    byId('title').textContent = 'Урок завершён';
    next.hidden = true;
  };
  render();
}

function exportedCover(theme) {
  const offsets = { pickup: '0% 0%', counter: '50% 0%', warehouse: '100% 0%', trainer: '0% 100%', agent: '50% 100%', 'warehouse-worker': '100% 100%' };
  const tile = (key, extraClass = '') => offsets[key] ? `<div class="tile ${extraClass}" style="background-position:${offsets[key]}"></div>` : '';
  return `<div id="cover" class="${theme.style}">${tile(theme.location, 'location')}${tile(theme.character, 'portrait')}</div>`;
}

document.querySelector('#course-download').addEventListener('click', async event => {
  const button = event.currentTarget;
  const note = document.querySelector('#course-export-status');
  button.disabled = true;
  try {
    const data = lessonData();
    const archive = new JSZip();
    archive.file('imsmanifest.xml', `<?xml version="1.0" encoding="UTF-8"?><manifest identifier="SKILLAZ-DEMO" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"><metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata><organizations default="ORG"><organization identifier="ORG"><title>${xml(data.title)}</title><item identifier="LESSON" identifierref="SCO"><title>${xml(data.title)}</title></item></organization></organizations><resources><resource identifier="SCO" type="webcontent" adlcp:scormtype="sco" href="index.html"><file href="index.html"/><file href="course-art.webp"/></resource></resources></manifest>`);
    const cssAsset = getComputedStyle(coverPreview).getPropertyValue('--course-art').trim();
    const art = cssAsset.match(/^url\((.+)\)$/)?.[1].replace(/^['"]|['"]$/g, '');
    if (!art) throw new Error('Missing course art');
    if (art.startsWith('data:')) archive.file('course-art.webp', art.split(',')[1], { base64: true });
    else {
      const response = await fetch(art);
      if (!response.ok) throw new Error('Course art download failed');
      archive.file('course-art.webp', await response.arrayBuffer());
    }
    const script = `(${launchScorm12.toString()})(${JSON.stringify(data).replace(/</g, '\\u003c')});`;
    archive.file('index.html', `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${xml(data.title)}</title><style>body{font:16px/1.55 system-ui,sans-serif;color:#172238;background:#f4f6fa;margin:0;padding:24px}main{max-width:690px;margin:24px auto;background:#fff;padding:24px;border:1px solid #d8e0eb;border-radius:8px}button{display:block;font:inherit;padding:8px 12px;margin-top:8px;background:#fff;border:1px solid #d8e0eb;border-radius:6px;color:#172238;cursor:pointer}#next{background:#006ee8;color:#fff}button:disabled{opacity:.5;cursor:default}[hidden]{display:none}#cover{position:relative;height:210px;border-radius:8px;overflow:hidden;margin:12px 0;background:#e9eff8}.tile{position:absolute;aspect-ratio:1;background-image:url(course-art.webp);background-size:300% 200%}.location{width:100%;top:0}.portrait{width:23%;max-width:132px;bottom:9px;right:9px;border:2px solid white;border-radius:6px}.editorial .location{filter:grayscale(.8)}.business .location{filter:saturate(.4) brightness(.72)}main:has(.editorial) h1{font-family:Georgia,serif}</style><main><span id="step"></span>${exportedCover(data.theme)}<h1 id="title"></h1><p id="text"></p><div id="options"></div><p id="feedback" role="status"></p><button id="next">Далее</button></main><script>${script}<\/script></html>`);
    const blob = await archive.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'skillaz-course-demo-scorm12.zip';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    note.textContent = 'ZIP готов. Это учебный SCORM-пакет.';
  } catch {
    note.textContent = 'Не удалось собрать ZIP. Попробуйте ещё раз.';
  } finally { button.disabled = false; }
});

const idpDialog = document.querySelector('#idp-dialog');
const idp = id => document.getElementById(`idp-${id}`);
const taskGroups = [
  ['work', 'Развитие через опыт', 'Рабочая задача'],
  ['mentor', 'Развитие через взаимоотношения', 'Наставничество'],
  ['learning', 'Развитие через обучение', 'Обучение'],
];
const idpGoals = [
  {
    key: 'objections', skill: 'Работа с возражениями', score: '3,1',
    feedback: 'Уточняет запрос клиента, но в спорной ситуации не всегда предлагает следующий шаг.',
    name: 'Уверенно работать с возражениями клиентов',
    outcome: 'В четырёх из пяти наблюдаемых обращений уточнить причину возражения, предложить решение и проговорить следующий шаг.',
    tasks: [
      ['Разобрать пять сложных обращений', 'Зафиксировать возражение, ответ и следующий шаг для каждого обращения.', 'До 29 января'],
      ['Отработать две ситуации с наставником', 'Разобрать запись разговора с Мариной Орловой и повторить ответ с учётом обратной связи.', 'До 22 января'],
      ['Пройти курс «Работа с возражениями»', 'После курса выбрать две техники и применить их в реальных разговорах.', 'До 15 января'],
    ],
  },
  {
    key: 'feedback', skill: 'Обратная связь', score: '3,4',
    feedback: 'Даёт обратную связь вовремя; полезно чаще опираться на конкретный пример и договариваться о следующем действии.',
    name: 'Давать обратную связь по конкретным ситуациям',
    outcome: 'Провести три коротких разбора: назвать наблюдаемый факт и его эффект, затем договориться о следующем действии.',
    tasks: [
      ['Провести три коротких разбора рабочих ситуаций', 'Записать факт, эффект и договорённость по каждому разговору.', 'До 12 февраля'],
      ['Разобрать один разговор с наставником', 'Попросить Марину Орлову проверить, достаточно ли конкретны примеры и договорённости.', 'До 5 февраля'],
      ['Пройти урок «Обратная связь по фактам»', 'Подготовить два примера по схеме «ситуация — действие — эффект».', 'До 29 января'],
    ],
  },
];
let idpDraft;
let activeGoal = 0;

function setIdpSection(showGoals) {
  idp('goals').hidden = !showGoals;
  idp('assessment').hidden = showGoals;
  idp('tab-goals').setAttribute('aria-pressed', String(showGoals));
  idp('tab-assessment').setAttribute('aria-pressed', String(!showGoals));
}

function createIdpDraft(scope) {
  idpDraft = structuredClone(idpGoals);
  if (scope === 'short') {
    idpDraft[0].outcome = 'За две недели разобрать три обращения и хотя бы в двух предложить клиенту понятный следующий шаг.';
    idpDraft[0].tasks = [
      ['Разобрать три обращения за две недели', 'Отметить, в каких разговорах удалось предложить следующий шаг.', 'До 15 января'],
      ['Попросить наставника проверить один разговор', 'Получить рекомендацию Марины Орловой и применить её в следующем обращении.', 'До 14 января'],
      ['Пройти урок «Уточняющие вопросы»', 'Подготовить по одному вопросу для двух типовых возражений.', 'До 8 января'],
    ];
  }
  idp('status').textContent = 'Черновик';
  activeGoal = 0;
  setIdpSection(true);
  renderIdp();
  renderAssessment();
}

function renderIdp(focusGoal = false) {
  const goal = idpDraft[activeGoal];
  const menu = idp('goal-select');
  menu.replaceChildren();
  idpDraft.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.idpGoal = item.key;
    button.setAttribute('aria-pressed', String(index === activeGoal));
    const name = document.createElement('strong');
    name.textContent = item.name;
    const count = document.createElement('small');
    count.textContent = '0 из 3 задач';
    button.append(name, count);
    button.addEventListener('click', () => { activeGoal = index; renderIdp(true); });
    menu.append(button);
  });
  if (focusGoal) menu.children[activeGoal].focus({ preventScroll: true });
  idp('goal-name').textContent = goal.name;
  idp('goal-skill').textContent = `Компетенция: ${goal.skill} · ${goal.score} из 5 в оценке 360`;
  idp('goal-outcome').textContent = goal.outcome;
  idp('edit-form').hidden = true;
  const tasks = idp('task-groups');
  tasks.replaceChildren();
  taskGroups.forEach(([kind, label, qualifier], index) => {
    const [name, description, due] = goal.tasks[index];
    const detail = document.createElement('details');
    detail.dataset.idpKind = kind;
    const summary = document.createElement('summary');
    const heading = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = label;
    const task = document.createElement('span');
    task.textContent = name;
    heading.append(title, task);
    const badge = document.createElement('span');
    badge.className = 'idp-task-badge';
    badge.textContent = qualifier;
    summary.append(heading, badge);
    const extra = document.createElement('p');
    extra.textContent = `${description} ${due}.`;
    detail.append(summary, extra);
    tasks.append(detail);
  });
}

function renderAssessment() {
  const panel = idp('assessment');
  panel.replaceChildren();
  const note = document.createElement('p');
  note.textContent = 'Две зоны развития из доступного сотруднику отчёта 360. Баллы и комментарии приведены для примера.';
  panel.append(note);
  for (const goal of idpDraft) {
    const block = document.createElement('article');
    const title = document.createElement('h3');
    title.textContent = goal.skill;
    const score = document.createElement('strong');
    score.textContent = `${goal.score} из 5`;
    const feedback = document.createElement('p');
    feedback.textContent = goal.feedback;
    block.append(title, score, feedback);
    panel.append(block);
  }
}

idp('open').addEventListener('click', () => { if (idpDraft) idpDialog.showModal(); });
idp('tab-goals').addEventListener('click', () => setIdpSection(true));
idp('tab-assessment').addEventListener('click', () => setIdpSection(false));
idp('edit').addEventListener('click', () => {
  const current = idpDraft[activeGoal];
  idp('name-input').value = current.name;
  idp('result-input').value = current.outcome;
  idp('edit-form').hidden = false;
  idp('name-input').focus();
});
idp('cancel').addEventListener('click', () => { idp('edit-form').hidden = true; idp('edit').focus(); });
idp('edit-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = idp('name-input').value.trim();
  const outcome = idp('result-input').value.trim();
  if (!name || !outcome) return;
  Object.assign(idpDraft[activeGoal], { name, outcome });
  idp('status').textContent = 'Черновик';
  renderIdp();
  idp('edit').focus();
});
idp('save').addEventListener('click', () => { idp('status').textContent = 'Черновик сохранён'; });

const handoff = (prompt, label, answer, extra = {}) => ({ prompt, label, answer, ...extra });

const examples = {
  search: [
    handoff('Что проверить перед возвратом товара?', 'Что проверить', 'По учебному регламенту: найдите покупку, проверьте состояние товара и выберите причину возврата в кассовой системе.', { source: 'Регламент возвратов', section: '§ 2.1 · Приём товара', detail: 'Найдите покупку, проверьте товар и укажите причину возврата. Это учебный пример.' }),
    handoff('Что делать, если у покупателя нет чека?', 'Возврат без чека', 'Попробуйте найти покупку в кассовой системе по доступным данным. Если найти её не удалось, обратитесь к администратору смены.', { source: 'Регламент возвратов', section: '§ 2.2 · Возврат без чека', detail: 'В учебном примере покупку ищут в кассовой системе. Если данных не хватает, подключают администратора смены.' }),
    handoff('Можно вернуть одну позицию из заказа?', 'Частичный возврат', 'По учебному регламенту можно выбрать одну позицию из заказа. Сверьте количество и проверьте итоговую сумму перед подтверждением.', { source: 'Регламент возвратов', section: '§ 2.4 · Частичный возврат', detail: 'Выберите только возвращаемый товар. Остальные позиции не меняются. Перед подтверждением проверьте количество и сумму.' }),
    handoff('Когда звать администратора смены при возврате?', 'Нужна помощь', 'В учебном примере администратор нужен, если не удаётся найти покупку, касса блокирует операцию или ситуация не описана в регламенте.', { source: 'Памятка сотрудника магазина', section: 'Раздел «Нестандартные ситуации»', detail: 'Не подтверждайте операцию до консультации. Сообщите администратору, что уже проверили и какое сообщение показала система.' }),
    handoff('Где посмотреть, как оформить возврат в кассе?', 'Найти урок', 'В курсе «Возврат товара» есть урок «Оформление возврата в кассе» с демонстрацией и заданием для самопроверки.', { source: 'Курс «Возврат товара»', section: 'Урок 3 · Оформление возврата в кассе', detail: 'Учебный пример урока: найдите покупку, выберите позицию и причину, сверьте сумму. После демонстрации можно отработать шаги в задании.' }),
  ],
  tutor: [
    handoff('Помоги проверить, как я поняла урок.', 'Самопроверка', 'Начнём с примера. Чека нет. Что вы проверите первым?', { source: 'Найду покупку в кассовой системе', detail: 'Всё верно для этого упражнения: сначала найдите запись о покупке.' }),
    handoff('Объясни, зачем указывать причину возврата.', 'Разбор правила', 'Причина нужна, чтобы магазин мог отличить брак от других возвратов. Например, если товар не включается, фиксируем дефект, а не «покупатель передумал».', { source: 'Посмотреть ещё пример', detail: 'Если покупатель выбрал другой размер и товар в порядке, в учебном примере отмечаем, что размер не подошёл.' }),
    handoff('Дай практику на частичный возврат.', 'Практика', 'В заказе три товара, но клиент возвращает один. Как убедиться, что в операции не окажутся остальные позиции?', { source: 'Выберу одну позицию и сверю сумму', detail: 'Верно. Сначала выберите нужную позицию и количество, затем проверьте сумму до подтверждения.' }),
    handoff('Как объяснить покупателю, что нужна проверка?', 'Диалог с клиентом', 'Начните с того, что вы можете сделать сейчас. Например: «Я найду вашу покупку и проверю, как оформить возврат».', { source: 'Потренировать следующую реплику', detail: 'Если покупка не находится, объясните следующий шаг: «Не вижу заказ по этим данным. Позову администратора, чтобы проверить другим способом».' }),
    handoff('Что делать, если я случайно начала оформлять возврат второй раз?', 'Разбор ошибки', 'Проверьте историю операции. Если возврат уже зарегистрирован, не подтверждайте его второй раз и обратитесь к администратору.', { source: 'Проверить порядок действий', detail: 'История операции → статус возврата → обращение к администратору, если операция уже проведена или статус непонятен.' }),
  ],
  employee: [
    handoff('Собери план развития на основе моей оценки 360.', 'План по оценке 360', 'В оценке 360 выделяются две зоны роста: работа с возражениями и обратная связь. Подготовил две цели и задачи по каждой: практика, работа с наставником и обучение.', { idp: 'full' }),
    handoff('Что поставить в план на ближайшие две недели по итогам оценки 360?', 'План на две недели', 'По оценке 360 предлагаю начать с работы с возражениями. Для этой цели расписал задачи по трём направлениям на две недели. Вторую цель оставил без сокращения.', { idp: 'short' }),
  ],
  manager: [
    handoff('Покажи, кто просрочил курс «Возврат товара» или не прошёл итоговый тест.', 'Просрочки и тесты', 'Два сотрудника требуют внимания. Вот статусы по курсу.', { rows: [true, true], detail: 'Учебные данные: Анна просрочила курс на три дня. Иван прошёл материал, но не сдал итоговый тест.' }),
    handoff('Покажи только просрочки по курсу «Возврат товара».', 'Только просрочки', 'В вашей команде один сотрудник с просроченным сроком.', { rows: [true, false], detail: 'Учебный пример: Анне Соколовой курс назначен, но ещё не завершён. Просрочка составляет три дня.' }),
  ],
  admin: [
    handoff('Собери оценку 360 для руководителей магазинов. Подбери респондентов из их команд.', 'Оценка по командам', 'Подготовил черновик по шаблону «Управление командой». Предложил прямых подчинённых. Анкеты ещё не отправлены.'),
    handoff('Подготовь оценку 360 для руководителей магазинов. Добавь их команды и самооценку.', 'С самооценкой', 'Добавил в черновик прямых подчинённых и самооценку каждого руководителя. Проверьте список перед запуском.', { self: true }),
  ],
  assignment: [
    handoff('Назначь курс «Возврат товара» кассирам Московской области и Татарстана на 14 дней.', 'Срок 14 дней', 'Курс найден. Проверьте регионы и срок: до подтверждения назначение не запускается.', { days: 14 }),
    handoff('Подготовь тот же курс для кассиров Московской области и Татарстана. Дай 21 день.', 'Срок 21 день', 'Аудитория та же. Поставил срок 21 день с даты назначения. Проверьте черновик.', { days: 21 }),
    handoff('Подготовь назначение кассирам Татарстана на 10 дней. Напомни за день до срока.', 'Татарстан + напоминание', 'Подобрал сотрудников в Татарстане и исключил повторные назначения. Проверьте список и напоминание.', { days: 10, region: 'kazan', alert: '1' }),
  ],
  course: [
    handoff('Собери урок для сотрудников ПВЗ: как найти заказ, проверить его и выдать клиенту.', 'Выдача заказа', '', { heading: 'Клиент пришёл за заказом', task: 'Что нужно проверить перед выдачей заказа?' }),
    handoff('Сделай тренировку: что делать сотруднику ПВЗ, если статус заказа не позволяет его выдать?', 'Заказ не готов', '', { heading: 'Заказ не готов к выдаче', task: 'На экране статус «В пути». Как поступить?', variant: 'blocked' }),
  ],
};

function bindPrompt({ form, input, toolbar, getExamples, onSend }) {
  let choice = 0;
  let typed = false;
  let frame;
  let target;
  const clearTyping = () => { window.cancelAnimationFrame(frame); target = null; };

  function fill(index) {
    clearTyping();
    choice = index;
    typed = true;
    target = getExamples()[index].prompt;
    const complete = target;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      input.value = complete;
      clearTyping();
      return;
    }
    const start = performance.now();
    const initial = Math.min(6, complete.length);
    input.value = complete.slice(0, initial);
    function tick(now) {
      const progress = Math.min(1, (now - start) / 220);
      input.value = complete.slice(0, initial + Math.floor((complete.length - initial) * progress));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
      else clearTyping();
    }
    frame = window.requestAnimationFrame(tick);
  }

  function reset() {
    clearTyping();
    choice = 0;
    typed = false;
    input.value = '';
    toolbar.replaceChildren();
    getExamples().forEach((example, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'prompt-example';
      button.textContent = example.label;
      button.addEventListener('click', () => { fill(index); input.focus({ preventScroll: true }); });
      toolbar.append(button);
    });
  }

  input.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !input.value && !typed) fill(0);
  });
  input.addEventListener('beforeinput', clearTyping);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = (target || input.value).trim();
    if (!text) return;
    const example = getExamples().find(item => item.prompt === text) || getExamples()[choice];
    clearTyping();
    input.value = '';
    onSend(text, example);
  });
  reset();
  return reset;
}

function createComposer(target) {
  const panel = document.createElement('div');
  panel.className = 'demo-input';
  panel.innerHTML = '<div class="demo-tools" aria-label="Примеры запроса"></div><form class="live-composer"><input type="text" aria-label="Запрос для Skillaz AI" placeholder="Спросите Skillaz AI" maxlength="200" autocomplete="off"><button type="submit" aria-label="Отправить запрос" title="Отправить"><svg class="icon"><use href="#i-right"/></svg></button></form>';
  if (target.matches('.composer')) target.replaceWith(panel);
  else target.append(panel);
  return { form: panel.querySelector('form'), input: panel.querySelector('input'), toolbar: panel.querySelector('.demo-tools') };
}

function prepareConversation(pane) {
  const output = document.createElement('div');
  output.className = 'demo-output';
  const nodes = [...pane.children].filter(element => !element.matches('.context-chip'));
  output.append(...nodes);
  output.hidden = true;
  pane.append(output);
  const idle = document.createElement('div');
  idle.className = 'demo-ready';
  const intro = { search: 'Поиск по материалам компании', tutor: 'Разбор урока и самопроверка', employee: 'Оценка и план развития', manager: 'Обучение команды', admin: 'Подготовка оценки 360' };
  idle.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-spark"/></svg><strong></strong>';
  idle.querySelector('strong').textContent = intro[pane.dataset.pane];
  pane.append(idle);
  return { output, idle };
}

for (const group of document.querySelectorAll('[data-tabs="ai"],[data-tabs="roles"]')) {
  const conversations = new Map();
  for (const pane of group.querySelectorAll('.chat-body')) conversations.set(pane.dataset.pane, prepareConversation(pane));
  let scenario = group.querySelector('button[data-view][aria-pressed="true"]').dataset.view;
  const reset = bindPrompt({
    ...createComposer(group.querySelector('.composer')),
    getExamples: () => examples[scenario],
    onSend: (text, example) => {
      const { output, idle } = conversations.get(scenario);
      output.querySelector('.chat-question').textContent = text;
      output.querySelector('.chat-answer').textContent = example.answer;
      const source = output.querySelector('.source');
      if (example.detail) source.dataset.details = example.detail;
      if (example.source) source.querySelector('span').firstChild.textContent = example.source;
      if (example.section) source.querySelector('small').textContent = example.section;
      if (example.rows) output.querySelectorAll('.result-list li').forEach((item, index) => { item.hidden = !example.rows[index]; });
      if (example.idp) createIdpDraft(example.idp);
      if (scenario === 'admin') document.querySelector('#review-self').hidden = !example.self;
      idle.hidden = true;
      output.hidden = false;
      output.querySelector('.chat-answer').setAttribute('aria-live', 'polite');
    },
  });
  group.addEventListener('demoview', event => { scenario = event.detail; reset(); });
}

const assignmentChat = document.querySelector('.admin-chat');
const assignmentPanel = document.querySelector('.assignment');
const assignmentQuestion = assignmentChat.querySelector('.chat-question');
assignmentPanel.hidden = assignmentQuestion.hidden = adminMessage.hidden = true;
bindPrompt({
  ...createComposer(assignmentChat),
  getExamples: () => examples.assignment,
  onSend: (text, example) => {
    adminStep = 0;
    adminStatus.textContent = 'ЧЕРНОВИК';
    adminConfirm.textContent = 'Подтвердить в демо';
    adminReset.hidden = true;
    closeAdminForm();
    updateTerm(example.days);
    updateConditions(example.region || 'all', example.alert || '3');
    adminSummary.hidden = true;
    assignmentQuestion.textContent = text;
    adminMessage.textContent = example.answer;
    assignmentPanel.hidden = assignmentQuestion.hidden = adminMessage.hidden = false;
  },
});

const courseForm = document.querySelector('#course-prompt');
bindPrompt({
  form: courseForm,
  input: courseForm.querySelector('textarea'),
  toolbar: courseForm.querySelector('.demo-tools'),
  getExamples: () => examples.course,
  onSend: (_text, example) => generateCourse(example),
});

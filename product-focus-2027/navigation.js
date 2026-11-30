const slides = Array.from(document.querySelectorAll('.slide'));
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const fullscreen = document.querySelector('#fullscreen');
const contents = document.querySelector('#contents');
const details = document.querySelector('#detail');
const mockScreen = document.querySelector('#mock-screen');
const mockStage = document.querySelector('#mock-stage');
const reviewDialog = document.querySelector('#review-dialog');
const number = value => String(value).padStart(2, '0');
let active = -1;
let shownMock = null;

function selectSlide(index, { updateAddress = true, focus = true } = {}) {
  if (index < 0 || index >= slides.length || index === active) return;
  if (shownMock) closeMock();
  if (active >= 0) {
    const previousSlide = slides[active];
    previousSlide.classList.remove('is-active');
  }
  active = index;
  const slide = slides[index];
  slide.classList.add('is-active');
  document.querySelector('#position').textContent = `${number(index + 1)} / ${number(slides.length)}`;
  document.querySelector('#progress-bar').style.width = `${100 * (index + 1) / slides.length}%`;
  previous.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  if (updateAddress) {
    try { history.pushState(null, '', `#${slide.id}`); }
    catch { window.location.hash = slide.id; }
  }
  if (focus) slide.querySelector('h1,h2').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function fromAddress() {
  selectSlide(Math.max(0, slides.findIndex(slide => `#${slide.id}` === location.hash)), { updateAddress: false, focus: false });
}

for (const [index, slide] of slides.entries()) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  const title = slide.querySelector('h1,h2').cloneNode(true);
  title.querySelectorAll('br').forEach(br => br.replaceWith(' '));
  button.textContent = title.textContent;
  button.addEventListener('click', () => {
    contents.close();
    selectSlide(index);
  });
  item.append(button);
  document.querySelector('#slide-links').append(item);
}

previous.addEventListener('click', () => selectSlide(active - 1));
next.addEventListener('click', () => selectSlide(active + 1));
document.querySelector('#contents-open').addEventListener('click', () => contents.showModal());
async function togglePresentation() {
  if (document.fullscreenElement) { await document.exitFullscreen(); return; }
  if (document.body.classList.contains('presentation-mode')) {
    document.body.classList.remove('presentation-mode');
    return;
  }
  try {
    if (document.fullscreenEnabled) { await document.documentElement.requestFullscreen(); return; }
  } catch { /* Use the deck-only view if the host blocks fullscreen. */ }
  document.body.classList.add('presentation-mode');
}
fullscreen.addEventListener('click', togglePresentation);
document.addEventListener('fullscreenchange', () => {
  document.body.classList.toggle('presentation-mode', Boolean(document.fullscreenElement));
  if (!document.fullscreenElement && shownMock?.ownsFullscreen) closeMock();
  const title = document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'Во весь экран';
  fullscreen.title = title;
  fullscreen.setAttribute('aria-label', title);
});

async function openMock(visual, opener) {
  if (shownMock) return;
  const anchor = document.createComment('mock position');
  const title = visual.closest('.slide').querySelector('h2').textContent;
  visual.before(anchor);
  const session = { visual, opener, anchor, ownsFullscreen: false };
  shownMock = session;
  document.querySelector('#mock-title').textContent = title;
  mockStage.append(visual);
  mockScreen.showModal();
  document.querySelector('#mock-close').focus({ preventScroll: true });
  if (!document.fullscreenElement && document.fullscreenEnabled) {
    try {
      await document.documentElement.requestFullscreen();
      if (shownMock === session) session.ownsFullscreen = true;
      else if (document.fullscreenElement) await document.exitFullscreen();
    } catch { /* Dialog still fills the viewport in a restrictive host. */ }
  }
}

function closeMock() {
  if (!shownMock) return;
  const { visual, anchor, opener, ownsFullscreen } = shownMock;
  shownMock = null;
  anchor.replaceWith(visual);
  mockScreen.close();
  if (ownsFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  opener.focus({ preventScroll: true });
}

document.querySelector('#mock-close').addEventListener('click', closeMock);
mockScreen.addEventListener('cancel', event => { event.preventDefault(); closeMock(); });

for (const visual of document.querySelectorAll('.visual')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'demo-zoom';
  button.title = 'Открыть макет на весь экран';
  button.setAttribute('aria-label', button.title);
  button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-full"/></svg>';
  button.addEventListener('click', () => openMock(visual, button));
  visual.querySelector('.visual-top').append(button);
}

function switchView(group, view) {
  const selected = view === 'compose' ? 'generate' : view;
  group.querySelectorAll('button[data-view]').forEach(option => option.setAttribute('aria-pressed', String(option.dataset.view === selected)));
  group.querySelectorAll('[data-pane]').forEach(pane => { pane.hidden = pane.dataset.pane !== view; });
  if (group.contains(phoneViewport)) phoneViewport.scrollTo({ top: 0, behavior: 'instant' });
  group.dispatchEvent(new CustomEvent('demoview', { detail: view }));
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { view, step, details: detail, goto } = button.dataset;
  if (view || step) {
    const group = button.closest('[data-tabs]');
    switchView(group, view || step);
    if (step) group.querySelector(`.scorm-steps button[aria-pressed="true"]`)?.focus({ preventScroll: true });
  }
  if (detail) {
    document.querySelector('#detail-title').textContent = button.closest('.lesson') ? 'Разбор ответа' : button.innerText.split('\n')[0];
    document.querySelector('#detail-text').textContent = detail;
    details.showModal();
  }
  if (goto) selectSlide(Number(goto) - 1);
});

document.querySelector('#review-open').addEventListener('click', () => reviewDialog.showModal());

const phoneViewport = document.querySelector('#phone-viewport');
document.querySelector('#phone-scroll-button').addEventListener('click', () => {
  const distance = phoneViewport.scrollHeight - phoneViewport.clientHeight;
  const atEnd = phoneViewport.scrollTop >= distance - 2;
  phoneViewport.scrollTo({ top: atEnd ? 0 : distance, behavior: 'instant' });
});

for (const input of document.querySelectorAll('[data-preview-field]')) {
  const preview = document.querySelector(`[data-preview-value="${input.dataset.previewField}"]`);
  input.addEventListener('input', () => { preview.textContent = input.value; });
}

const adminMessage = document.querySelector('#admin-message');
const adminStatus = document.querySelector('#admin-status');
const adminConfirm = document.querySelector('#admin-confirm');
const adminReset = document.querySelector('#admin-reset');
const adminForm = document.querySelector('#admin-form');
const adminEdit = document.querySelector('#admin-edit');
const adminTerm = document.querySelector('#admin-term');
const adminDays = document.querySelector('#admin-days');
const adminRegionInput = document.querySelector('#admin-region');
const adminAlert = document.querySelector('#admin-alert');
const adminSummary = document.querySelector('#admin-summary');
const audienceDialog = document.querySelector('#audience-dialog');
const draftMessage = adminMessage.textContent;
let adminStep = 0;
let selectedDays = 14;
let selectedRegion = 'all';
let selectedAlert = '3';
const cohorts = {
  moscow: { label: 'Московская область', total: 15, repeated: 2, sample: ['Анна Соколова', 'Иван Морозов', 'Вера Петрова'] },
  kazan: { label: 'Татарстан', total: 9, repeated: 1, sample: ['Алина Ахметова', 'Тимур Хасанов', 'Диана Валеева'] },
};
const activeCohorts = () => selectedRegion === 'all' ? Object.values(cohorts) : [cohorts[selectedRegion]];
const audienceCount = () => activeCohorts().reduce((total, cohort) => total + cohort.total, 0);
const repeatedCount = () => activeCohorts().reduce((total, cohort) => total + cohort.repeated, 0);
const employeesText = count => `${count} ${new Intl.PluralRules('ru').select(count) === 'one' ? 'сотрудник' : new Intl.PluralRules('ru').select(count) === 'few' ? 'сотрудника' : 'сотрудников'}`;
function updateConditions(region, alert) {
  selectedRegion = region;
  selectedAlert = alert;
  document.querySelector('#admin-regions').textContent = activeCohorts().map(cohort => cohort.label).join(', ');
  document.querySelector('#admin-reminder').textContent = alert === '0' ? 'Не отправлять' : `За ${alert} ${alert === '1' ? 'день' : 'дня'} до окончания`;
  document.querySelector('#admin-reach').textContent = `${employeesText(audienceCount())} · без повторных назначений`;
}
function closeAdminForm() {
  adminForm.hidden = true;
  adminEdit.hidden = false;
  adminConfirm.hidden = false;
}
function updateTerm(days) {
  selectedDays = days;
  const count = new Intl.PluralRules('ru').select(days);
  adminTerm.textContent = `${days} ${({ one: 'день', few: 'дня', many: 'дней' })[count] ?? 'дня'} с даты назначения`;
}
adminMessage.setAttribute('aria-live', 'polite');
adminEdit.addEventListener('click', () => {
  adminForm.hidden = false;
  adminEdit.hidden = true;
  adminConfirm.hidden = true;
  adminDays.value = selectedDays;
  adminRegionInput.value = selectedRegion;
  adminAlert.value = selectedAlert;
  adminDays.focus();
});
document.querySelector('#admin-cancel').addEventListener('click', () => { closeAdminForm(); adminEdit.focus(); });
adminForm.addEventListener('submit', event => {
  event.preventDefault();
  updateTerm(adminDays.valueAsNumber);
  updateConditions(adminRegionInput.value, adminAlert.value);
  closeAdminForm();
  adminConfirm.focus();
});
document.querySelector('#admin-audience').addEventListener('click', () => {
  document.querySelector('#audience-total').textContent = `${employeesText(audienceCount())} получат назначение. Ниже — примеры из списка.`;
  document.querySelector('#audience-note').textContent = `Уже назначен этот курс: ${employeesText(repeatedCount())}. Повторно не назначаем.`;
  const list = document.querySelector('#audience-sample');
  list.replaceChildren();
  for (const { label, sample } of activeCohorts()) for (const name of sample) {
    const row = document.createElement('li');
    const employee = document.createElement('strong');
    const region = document.createElement('span');
    employee.textContent = name;
    region.textContent = label;
    row.append(employee, region);
    list.append(row);
  }
  audienceDialog.showModal();
});
adminConfirm.addEventListener('click', () => {
  adminStep++;
  adminStatus.textContent = 'ПОДТВЕРЖДЕНО В ДЕМО';
  adminMessage.textContent = adminStep === 1 ? 'В демо назначение подтверждено. Можно посмотреть сводку по запуску.' : `Учебный пример: ${employeesText(audienceCount())} получили курс. Данные о прохождении появятся после начала обучения.`;
  if (adminStep > 1) {
    adminSummary.textContent = `Назначено: ${audienceCount()} · без дублей: ${repeatedCount()} пропущено · напоминание: ${document.querySelector('#admin-reminder').textContent.toLowerCase()}`;
    adminSummary.hidden = false;
  }
  adminConfirm.textContent = 'Показать сводку';
  adminConfirm.hidden = adminStep > 1;
  adminEdit.hidden = true;
  adminReset.hidden = false;
  if (adminStep > 1) adminReset.focus();
});
adminReset.addEventListener('click', () => {
  adminStep = 0;
  adminStatus.textContent = 'ЧЕРНОВИК';
  adminMessage.textContent = draftMessage;
  adminConfirm.textContent = 'Подтвердить в демо';
  closeAdminForm();
  updateTerm(14);
  updateConditions('all', '3');
  adminSummary.hidden = true;
  adminReset.hidden = true;
  adminConfirm.focus();
});

document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard-nav'));
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.body.classList.add('keyboard-nav');
  if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || event.target.matches('#phone-viewport,input,textarea,select,[contenteditable]')) return;
  if (event.key.toLowerCase() === 'f') { event.preventDefault(); togglePresentation(); return; }
  if (event.key === 'Escape' && !document.fullscreenElement) document.body.classList.remove('presentation-mode');
  const destination = { ArrowLeft: active - 1, ArrowRight: active + 1, PageUp: active - 1, PageDown: active + 1, Home: 0, End: slides.length - 1 }[event.key];
  if (destination !== undefined) {
    event.preventDefault();
    selectSlide(destination);
  }
});
window.addEventListener('hashchange', fromAddress);
fromAddress();
document.documentElement.classList.add('deck-ready');

'use strict';

const plantKey = ['4', '6', '2', '1', '5', '3'];
const knowledgeKey = ['2', '1', '4', '3', '4', '2', '3', '1'];
const storageKey = 'mimi-cream-farm:herb-exam:2026-12';
const form = document.querySelector('#exam');
const finished = document.querySelector('#finished');
const submitButton = document.querySelector('#submit');
const plantFields = [...form.querySelectorAll('.plant-answer')];
const studentFields = [...form.querySelectorAll('.student input')];
const regularNames = [
  ...plantFields.map(field => field.name),
  ...knowledgeKey.map((_, index) => `q${index + 1}`),
];
const allNames = [...studentFields.map(field => field.name), ...regularNames, 'bonus'];

function grade(answers) {
  const plant = plantKey.filter((key, index) => answers[`plant${index + 1}`] === key).length * 10;
  const knowledge = knowledgeKey.filter((key, index) => answers[`q${index + 1}`] === key).length * 5;
  const bonus = answers.bonus === '2' ? 5 : 0;
  return { plant, knowledge, bonus, total: plant + knowledge + bonus };
}

function currentAnswers() {
  const values = Object.fromEntries(new FormData(form));
  return Object.fromEntries(allNames.map(name => [name, (values[name] ?? '').trim()]));
}

function save(answers, submitted) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ answers, submitted }));
  } catch {
    // The current page still works when session storage is unavailable.
  }
}

function readDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function updatePlantOptions() {
  const selected = new Set(plantFields.map(field => field.value).filter(Boolean));
  for (const field of plantFields) {
    const valid = !field.value || plantFields.filter(other => other.value === field.value).length === 1;
    field.setCustomValidity(valid ? '' : '每個圖片編號只能使用一次。');
    for (const option of field.options) {
      option.disabled = Boolean(option.value && option.value !== field.value && selected.has(option.value));
    }
  }
}

function updateCount(answers) {
  const answered = regularNames.filter(name => answers[name]).length;
  document.querySelector('#progress').textContent = `已作答 ${answered}／${regularNames.length} 題，加分題${answers.bonus ? '已作答' : '未作答'}`;
}

function showResult(answers) {
  const scores = grade(answers);
  document.querySelector('#student-result').textContent = `${answers.className}　${answers.seat} 號　${answers.studentName}`;
  document.querySelector('#total-result').textContent = scores.total;
  document.querySelector('#plant-result').textContent = `${scores.plant}／60`;
  document.querySelector('#knowledge-result').textContent = `${scores.knowledge}／40`;
  document.querySelector('#bonus-result').textContent = `+${scores.bonus}／5`;
  form.hidden = true;
  finished.hidden = false;
  document.querySelector('#result-heading').focus();
}

function restoreDraft() {
  const draft = readDraft();
  if (!draft?.answers || typeof draft.answers !== 'object') return;
  for (const field of [...studentFields, ...plantFields]) {
    const value = draft.answers[field.name];
    if (typeof value === 'string') field.value = value;
  }
  for (const field of form.querySelectorAll('input[type="radio"]')) {
    field.checked = draft.answers[field.name] === field.value;
  }
  const answers = currentAnswers();
  if (draft.submitted === true && studentFields.every(field => answers[field.name])) {
    showResult(answers);
  }
}

form.addEventListener('input', event => {
  if (studentFields.includes(event.target)) event.target.setCustomValidity('');
  updatePlantOptions();
  const answers = currentAnswers();
  updateCount(answers);
  save(answers, false);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  for (const field of studentFields) {
    field.value = field.value.trim();
    field.setCustomValidity(field.value === '' ? '請填寫這個欄位。' : '');
  }
  updatePlantOptions();
  if (!form.reportValidity()) return;
  const answers = currentAnswers();
  const unanswered = regularNames.filter(name => !answers[name]).length;
  const prompt = unanswered
    ? `還有 ${unanswered} 題未作答，空白以 0 分計。確定交卷嗎？`
    : '確定交卷嗎？交卷後無法修改本次作答。';
  if (!window.confirm(prompt)) return;
  save(answers, true);
  showResult(answers);
});

document.querySelector('#restart').addEventListener('click', () => {
  if (!window.confirm('清除這份成績，開始下一份測驗嗎？')) return;
  form.reset();
  for (const field of studentFields) field.setCustomValidity('');
  save(currentAnswers(), false);
  updatePlantOptions();
  updateCount(currentAnswers());
  finished.hidden = true;
  form.hidden = false;
  studentFields[0].focus();
});

restoreDraft();
updatePlantOptions();
updateCount(currentAnswers());
submitButton.disabled = false;

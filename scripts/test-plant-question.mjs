import assert from 'node:assert/strict';
import {test} from 'node:test';
import {answerQuestion} from '../herb-cutting-journal/plant-question.js';

test('recognizes the focus of short plant questions', () => {
  const questions = [
    ['怎麼插', 'cuttings'],
    ['土插', 'cuttings'],
    ['水插扦插', 'water-rooting'],
    ['多久澆一次', 'watering'],
    ['薄荷多久澆一次？', 'watering'],
    ['土太乾', 'watering'],
    ['葉子黃', 'yellow'],
    ['請問薄荷的葉子黃了', 'yellow'],
    ['葉子軟了', 'wilt'],
    ['葉片軟掉', 'wilt'],
    ['要曬嗎', 'light'],
    ['要不要曬', 'light'],
    ['水混濁', 'water-rooting'],
    ['隔幾天換一次水', 'water-rooting'],
    ['還沒長根', 'roots'],
    ['沒根', 'roots'],
    ['長出根了', 'roots'],
    ['種子怎麼種', 'seed'],
    ['換盆要等多久', 'repot'],
    ['薄荷', 'mint'],
    ['艾草呢？', 'mugwort'],
    ['薄荷怎麼照顧', 'mint'],
    ['萬壽菊', 'marigold']
  ];
  for (const [question, topic] of questions) {
    assert.deepEqual(answerQuestion(question).map(answer => answer.id), [topic], question);
  }
});

test('answers a short question about how often to change water with a starting interval', () => {
  const [answer] = answerQuestion('多久換水？');
  assert.equal(answer.id, 'water-rooting');
  assert.match(answer.mimi, /每週/);
  assert.ok(answer.sources.length);
});

test('uses the previous topic for a bare follow-up and follows an explicit new topic', () => {
  const [followup] = answerQuestion('還要等幾天？', 'water-rooting');
  assert.equal(followup.id, 'water-rooting');
  assert.match(followup.mimi, /每週/);
  assert.equal(answerQuestion('那土插呢？', 'water-rooting')[0].id, 'cuttings');
});

test('keeps specific questions, separate questions and safety guidance working', () => {
  assert.equal(answerQuestion('扦插多久才會生根？')[0].id, 'roots');
  assert.equal(answerQuestion('水插長根後怎麼換盆？')[0].id, 'repot');
  assert.equal(answerQuestion('葉子變黃了還要澆水嗎？')[0].id, 'yellow');
  assert.equal(answerQuestion('薄荷的葉子有蟲怎麼辦？')[0].id, 'pests');
  assert.deepEqual(answerQuestion('換水？還要曬太陽嗎？').map(answer => answer.id), ['water-rooting', 'light']);
  assert.equal(answerQuestion('薄荷能吃嗎？')[0].id, 'teacher');
  assert.equal(answerQuestion('有小蟲可以噴殺蟲劑嗎？')[0].id, 'teacher');
});

test('asks for the missing focus when it cannot tell what the student means', () => {
  for (const question of ['它怎麼了？', '怎麼種？', '魚缸換水', '我今天很累', '']) {
    assert.deepEqual(answerQuestion(question).map(answer => answer.id), ['clarify'], question);
  }
});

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

test('answers the photographed question and other ways of asking about fertilizer at sprouting', () => {
  for (const question of ['發芽藥施肥嗎', '剛發芽要施肥嗎？', '小芽需要肥嗎', '發芽藥是肥料嗎', '剛發芽要加營養液嗎']) {
    const [answer] = answerQuestion(question);
    assert.equal(answer.id, 'seed-fertilizer', question);
    assert.match(answer.mimi, /先不用施肥.*真葉/);
    assert.ok(answer.sources.length);
    assert.match(answer.suggestion, /真葉/);
  }
  assert.match(answerQuestion('發芽藥施肥嗎')[0].mimi, /包裝/);
  assert.equal(answerQuestion('扦插發芽要施肥嗎')[0].id, 'fertilizer');
  assert.equal(answerQuestion('水插剛冒芽要施肥嗎')[0].id, 'fertilizer');
});

test('answers a recognizable concern even when extra words lower the similarity', () => {
  for (const [question, topic] of [
    ['扦插後多久能施肥', 'fertilizer'],
    ['它需要肥嗎', 'fertilizer'],
    ['葉子曬焦了', 'yellow'],
    ['艾草葉子焦了', 'yellow'],
    ['我的薄荷葉有點黃，現在要怎麼救', 'yellow'],
    ['土有積水', 'soil'],
    ['是不是要加水', 'add-water'],
    ['長蟲了', 'pests'],
    ['發芽要多久', 'seed'],
    ['水插的枝條變黑了', 'cutting-trouble'],
    ['發芽跟長根是不是一樣', 'sprout-or-root']
  ]) assert.equal(answerQuestion(question)[0].id, topic, question);
});

test('offers a concrete first check for ambiguous observations and keeps unrelated cues out of plant diagnoses', () => {
  const [answer] = answerQuestion('它怎麼了？');
  assert.equal(answer.id, 'observe');
  assert.match(answer.mimi, /乾濕.*水.*混濁/);
  assert.ok(answer.suggestion);
  assert.match(answerQuestion('怎麼種？')[0].mimi, /種子.*枝條/);
  for (const question of ['魚缸換水', '魚缸水混濁了', '衣服變黃', '我今天很沒精神']) {
    assert.equal(answerQuestion(question)[0].id, 'observe', question);
  }
  assert.deepEqual(answerQuestion(''), []);
});

test('the next-question button has a distinct, relevant answer', () => {
  const [first] = answerQuestion('發芽藥施肥嗎');
  const [next] = answerQuestion(first.suggestion, first.id);
  assert.equal(next.id, 'true-leaves');
  assert.match(next.mimi, /子葉.*後來.*真葉/);
});

test('distinguishes rooting products from fertilizer and gives a direct answer', () => {
  const [answer] = answerQuestion('扦插一定要用發根粉嗎？');
  assert.equal(answer.id, 'rooting-product');
  assert.match(answer.mimi, /不一定.*包裝/);
});

test('answers independent questions in the same submission', () => {
  assert.deepEqual(
    answerQuestion('發芽要施肥嗎？葉子黃了怎麼辦？要曬嗎？多久換水？').map(answer => answer.id),
    ['seed-fertilizer', 'yellow', 'light', 'water-rooting']
  );
});

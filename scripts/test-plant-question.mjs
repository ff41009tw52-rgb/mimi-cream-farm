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

test('gives sourced rooting estimates for the named plant and method', () => {
  const [both] = answerQuestion('薄荷大概多久會長根');
  assert.match(both.mimi, /^薄荷扦插約 1～2 週.*水插約 2 週.*土插約 7～14 天/);
  assert.match(both.suggestion, /怎麼知道.*長根/);
  for (const question of ['薄荷水插什麼時候會生根？', '泡水的薄荷幾天會有根']) {
    const [answer] = answerQuestion(question);
    assert.match(answer.mimi, /^薄荷水插約 2 週/);
    assert.doesNotMatch(answer.mimi, /土插/);
    assert.ok(answer.sources.some(source => source.url.includes('nparks.gov.sg')));
  }
  assert.match(answerQuestion('薄荷插進土裡大約幾天發根')[0].mimi, /^薄荷土插約 7～14 天/);
  assert.match(answerQuestion('芳香萬壽菊土插幾週會長根')[0].mimi, /^芳香萬壽菊土插約 7～14 天/);
  assert.match(answerQuestion('艾草扦插多久長根')[0].mimi, /蘄艾.*3 週～1 個月.*移植/);
});

test('answers quantity, frequency, timing, and cause before general care', () => {
  for (const [question, lead] of [
    ['要澆多少水？', /^已長根的盆栽，土乾了就慢慢澆到盆底開始滴水/],
    ['薄荷每次多少水', /^已長根的盆栽，土乾了就慢慢澆到盆底開始滴水/],
    ['剛土插一次要澆幾毫升', /^剛土插.*微濕/],
    ['薄荷多久澆一次', /^薄荷.*土.*乾濕/],
    ['水插的水要加多高', /^加到.*枝節.*葉/],
    ['水插要隔幾天換水', /^水插可以先每週換水一到兩次/],
    ['薄荷種子多久發芽', /^薄荷種子.*20～25°C.*7～10 天/],
    ['水插的根要多長才可以換盆', /^可以把約 2.5 公分當作/],
    ['換盆要用多少土', /^先加一點介質.*舊土面/],
    ['水插換盆要放多少土', /^先放少量.*覆住根/],
    ['水插可以放在窗邊嗎', /^可以放在明亮的窗邊/],
    ['水插根長出來了怎麼辦', /^水插看到小根後.*水裡/],
    ['扦插後多久能施肥', /^等枝條長根、開始穩定生長後/],
    ['剛土插可以直接曬太陽嗎', /^先避開烈日直曬/],
    ['為什麼葉子會變黃', /^葉子變黃可能跟.*水分.*光線.*蟲害/],
    ['葉子黃了怎麼辦', /^先摸摸土.*葉背/]
  ]) assert.match(answerQuestion(question)[0].mimi, lead, question);
});

test('answers follow-ups in context and uses explicit changes in plant or method', () => {
  const [first] = answerQuestion('薄荷水插多久長根');
  for (const question of ['兩週了還沒有呢？', '已經14天還沒長根', '那還沒看到呢？']) {
    const [reply] = answerQuestion(question, first.context);
    assert.match(reply.mimi, /^薄荷水插.*先看.*枝節/);
    assert.doesNotMatch(reply.mimi, /盆土|拔起/);
  }
  assert.match(answerQuestion(first.suggestion, first.context)[0].mimi, /枝節.*細根/);
  assert.match(answerQuestion('那土插呢？', first.context)[0].mimi, /^薄荷土插約 7～14 天/);
  assert.match(answerQuestion('那芳香萬壽菊土插呢？', first.context)[0].mimi, /^芳香萬壽菊土插約 7～14 天/);
  assert.match(answerQuestion('那艾草呢？', first.context)[0].mimi, /^艾草/);
  assert.equal(answerQuestion('魚缸換水', first.context)[0].id, 'observe');
  const [watering]=answerQuestion('薄荷已長根的盆栽多久澆一次');
  assert.match(answerQuestion('那每次多少水？', watering.context)[0].mimi, /澆到盆底開始滴水/);
});

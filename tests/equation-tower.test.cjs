const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../learning-games/equation-tower.html'), 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const elements = new Map();
const listeners = new Map();
const timers = [];
let reducedMotion = true;
const document = {
  querySelector(selector) {
    if (!elements.has(selector)) {
      elements.set(selector, {
        innerHTML: '', textContent: '', open: false,
        addEventListener(event, callback) { listeners.set(selector + event, callback); },
        showModal() { this.open = true; },
        close() { this.open = false; },
        querySelector() { return null; },
        focus() {}
      });
    }
    return elements.get(selector);
  },
  addEventListener() {}
};
const browser = vm.createContext({
  document, window: { addEventListener() {} }, localStorage: { getItem() {}, setItem() {} },
  matchMedia: () => ({ matches: reducedMotion }),
  setTimeout(callback) { timers.push(callback); return callback; },
  clearTimeout(callback) {
    const index = timers.indexOf(callback);
    if (index >= 0) timers.splice(index, 1);
  }
});
vm.runInContext(code, browser);
const run = js => vm.runInContext(js, browser);
const read = js => JSON.parse(run(`JSON.stringify(${js})`));

const dialog = elements.get('#rules');
assert.equal(dialog.open, true);
assert.equal(elements.get('#rules-confirm').textContent, '開始遊戲');
assert.match(html, /<form method="dialog">/);
assert.equal((html.match(/<dt>/g) ?? []).length, 3);
assert.match(html, /先乘除，後加減/);
assert.doesNotMatch(html, /加碼/);
dialog.close();

run("enter('normal', 2); actions.pick('1-1'); actions.flip(); actions.pick('1-0')");
assert.deepEqual(read('state.piles[1]'), ['\u00d72', '+3'], 'Clicking the flipped preview should place it back in the same tower');
assert.equal(run('state.history.length'), 1);
assert.equal(run('state.pick'), null);
run("actions.drop(2)");
assert.equal(run('state.history.length'), 1, 'Placing again requires a new selection');
run("actions.pick('1-1'); actions.drop(2)");
assert.deepEqual(read('state.piles[2]'), ['\u00d72', '+3']);

const hardLevels = read('hard');
assert.deepEqual(hardLevels.map(level => level.proof.moves.length), [3, 4, 5, 6]);
function playRoute(route) {
  for (const { from, take, to, flip } of route) {
    assert.equal(run('state.done'), false);
    run(`actions.pick("${from}-${take - 1}")`);
    if (flip) run('actions.flip()');
    run(`actions.drop(${to})`);
  }
}
for (const mode of ['teach', 'normal']) {
  const count = run(`groups.${mode}.length`);
  for (let index = 0; index < count; index++) {
    run(`enter('${mode}', ${index})`);
    playRoute(read('state.level.steps ?? solutionFor(state.level).moves'));
    assert.equal(run('state.done'), true);
    assert.match(elements.get('#game').innerHTML, /太棒了！你用最少的/);
  }
}
assert(run('standard.every(level => level.rule === "flip")'));
run("enter('teach', 2)");
playRoute(read('state.level.steps'));
run('actions.compare()');
assert.equal(run('state.level.rule'), 'single');
assert.equal(run('state.level.mode'), 'teach');
playRoute(read('solutionFor(state.level).moves'));
run('actions.next()');
assert.equal(run('state.level.mode'), 'normal');

const confetti = elements.get('#confetti');
reducedMotion = false;
run("enter('normal', 2)");
playRoute([{from: 1, take: 1, to: 2}, {from: 1, take: 1, to: 2}, {from: 0, take: 1, to: 2}]);
assert.equal(run('state.done'), true);
assert.match(elements.get('#game').innerHTML, /完成！用了 3 步/);
assert.doesNotMatch(elements.get('#game').innerHTML, /太棒了/);
assert.equal(confetti.hidden, true);

run('actions.reset()');
const normalProof = read('solutionFor(state.level).moves');
playRoute(normalProof);
assert.match(elements.get('#game').innerHTML, /class="coach good best"/);
assert.equal(confetti.hidden, false);
assert.equal((confetti.innerHTML.match(/<span /g) ?? []).length, 66);
const particles = confetti.innerHTML;
run('actions.help()');
assert.equal(confetti.innerHTML, particles);
assert.equal(timers.length, 1);
timers.shift()();
assert.equal(confetti.hidden, true);
assert.equal(confetti.innerHTML, '');
run('actions.undo()');
playRoute(normalProof.slice(-1));
assert.equal(confetti.hidden, false);
run('actions.next()');
assert.equal(confetti.hidden, true);
assert.equal(timers.length, 0);

reducedMotion = true;
run("enter('normal', 2)");
playRoute(normalProof);
assert.match(elements.get('#game').innerHTML, /class="coach good best"/);
assert.equal(confetti.hidden, true);
assert.equal(timers.length, 0);

for (let index = 0; index < hardLevels.length; index++) {
  const level = hardLevels[index];
  run(`enter('hard', ${index})`);
  assert.match(elements.get('#game').innerHTML, /stack-guide[^>]*>(<span><\/span>){4}/);
  run("actions.help(); actions.tip('move')");
  timers.shift()();
  assert.doesNotMatch(elements.get('#help').innerHTML, /復原一步/);
  playRoute(level.proof.moves);
  assert.equal(run('state.done'), true);
  assert.equal(run('state.history.length'), level.proof.moves.length);
  assert.match(elements.get('#game').innerHTML, /太棒了！你用最少的/);
  if (index === 0) assert(run('state.piles.at(-1).length < 5'));
  run('actions.reset()');
  playRoute(level.alternateMoves ?? level.proof.moves);
  assert.equal(run('state.done'), true);
  assert(run('state.piles.at(-1).length >= 5'));
  assert.doesNotMatch(elements.get('#score').innerHTML, /層數/);
}

const before = read('state.piles');
listeners.get('#rules-openclick')();
assert.equal(dialog.open, true);
assert.equal(elements.get('#rules-confirm').textContent, '回到遊戲');
dialog.close();
assert.deepEqual(read('state.piles'), before);

function arithmetic(stack) {
  let total = 0;
  let term = Number(stack[0]);
  for (const card of stack.slice(1)) {
    if (card.startsWith('×')) term *= Number(card.slice(1));
    else {
      total += term;
      term = Number(card.replace('−', '-'));
    }
  }
  return total + term;
}

function verifyRoute(level, moves) {
  let board = level.piles.map(pile => [...pile]);
  for (let i = 0; i < moves.length; i++) {
    const { from, take, to, flip } = moves[i];
    assert(take > 0 && take <= board[from].length && (!flip || take > 1) && (flip || from !== to));
    const group = board[from].splice(0, take);
    if (flip) group.reverse();
    board[to].unshift(...group);
    const output = board.at(-1);
    const solved = /^\d+$/.test(output[0] ?? '') && output.slice(1).every(card => /^[+×−]/.test(card))
      && arithmetic(output) === level.target;
    assert.equal(solved, i === moves.length - 1);
  }
  return board.at(-1);
}

const patterns = read('hardPatterns.map(pattern=>makeHardLevel(pattern))');
for (const pattern of patterns) {
  verifyRoute(pattern, pattern.proof.moves);
  assert(verifyRoute(pattern, pattern.alternateMoves ?? pattern.proof.moves).length >= 5);
}

// Prove there is no shorter route for any underlying board. Piles A, B and C
// are interchangeable for this search. The output pile keeps its own identity.
function verifyMinimums(levels) {
  const start = levels[0].piles;
  const deck = [...new Set(start.flat())];
  const initial = start.map(stack => stack.map(card => deck.indexOf(card)).join(''));
  const number = String(deck.findIndex(card => /^\d+$/.test(card)));
  const limits = new Map(levels.map(level => [level.target, level.proof.moves.length - 1]));
  const limit = Math.max(...limits.values());
  const key = p => p.slice(0, 3).sort().join('/') + '/' + p[3];
  const seen = new Set([key(initial)]);
  const reversed = new Map();
  const values = new Map();
  let frontier = [initial];
  for (let depth = 1; depth <= limit; depth++) {
    const next = [];
    for (const board of frontier) {
      for (let from = 0; from < 4; from++) {
        for (let n = 1; n <= board[from].length; n++) {
          const prefix = board[from].slice(0, n);
          const suffix = board[from].slice(n);
          if (!reversed.has(prefix)) reversed.set(prefix, [...prefix].reverse().join(''));
          for (const block of new Set([prefix, reversed.get(prefix)])) {
            for (let to = 0; to < 4; to++) {
              if (from === to && block === prefix) continue;
              const changesOutput = from === 3 || to === 3;
              if (depth === limit && !changesOutput) continue;
              const after = board.slice();
              after[from] = suffix;
              after[to] = block + after[to];
              const output = after[3];
              if (changesOutput && output.startsWith(number)) {
                if (!values.has(output)) values.set(output, arithmetic([...output].map(i => deck[Number(i)])));
                const target = values.get(output);
                if (limits.has(target)) {
                  assert(depth > limits.get(target), `Shorter ${depth}-move answer for target ${target} on ${start}`);
                }
              }
              if (depth === limit) continue;
              const signature = key(after);
              if (!seen.has(signature)) {
                seen.add(signature);
                next.push(after);
              }
            }
          }
        }
      }
    }
    frontier = next;
  }
}

const layouts = new Map();
for (const level of patterns) {
  const key = JSON.stringify(level.piles);
  if (!layouts.has(key)) layouts.set(key, []);
  layouts.get(key).push(level);
}
for (const levels of layouts.values()) verifyMinimums(levels);

const generated = read(`(() => {
  let seed=7421;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const recent=[];
  const results=[];
  for(let i=0;i<320;i++){
    const level=randomHardPuzzle(recent,rng);
    if(!level||recent.includes(level.signature)) throw new Error("Repeated or missing hard puzzle");
    recent.push(level.signature);
    if(recent.length>26) recent.shift();
    results.push(level);
  }
  return results;
})()`);
const counts = new Map();
for (const level of generated) {
  const steps = level.proof.moves.length;
  assert(steps >= 3 && steps <= 6);
  assert.equal(level.rule, 'flip');
  assert.deepEqual(level.piles.map(pile => pile.length), [3, 3, 3, 0]);
  verifyRoute(level, level.proof.moves);
  assert(verifyRoute(level, level.alternateMoves ?? level.proof.moves).length >= 5);
  counts.set(steps, (counts.get(steps) ?? 0) + 1);
}
assert.equal(counts.size, 4);
assert(counts.get(5) > generated.length / 2);
const regular = read(`(() => {
  let seed=541;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  return Array.from({length:60}, () => randomPuzzle("normal", [], rng));
})()`);
for (const level of regular) {
  assert.equal(level.rule, 'flip');
  verifyRoute(level, level.proof.moves);
}
console.log('Verified the rules, tutorial comparison, minimum-step celebration, reduced motion, 23 hard patterns, and 380 generated games.');
console.log('Minimum move distribution:', Object.fromEntries([...counts].sort()));

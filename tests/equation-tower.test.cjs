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
  document, window: { addEventListener(event, callback) { listeners.set('window' + event, callback); } }, localStorage: { getItem() {}, setItem() {} },
  matchMedia: () => ({ matches: reducedMotion }),
  setTimeout(callback) { timers.push(callback); return callback; },
  clearTimeout(callback) {
    const index = timers.indexOf(callback);
    if (index >= 0) timers.splice(index, 1);
  }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../learning-games/equation-tower-core.js'), 'utf8'), browser);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../learning-games/equation-tower-rock-effects.js'), 'utf8'), browser);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../learning-games/equation-tower-battle.js'), 'utf8'), browser);
vm.runInContext(code, browser);
const run = js => vm.runInContext(js, browser);
const read = js => JSON.parse(run(`JSON.stringify(${js})`));

const dialog = elements.get('#rules');
assert.equal(dialog.open, true);
assert.equal(elements.get('#rules-confirm').textContent, '開始遊戲');
assert.match(html, /<form method="dialog">/);
const soloRules = html.split('id="solo-rules"')[1].split('</dl>')[0];
assert.equal((soloRules.match(/<dt>/g) ?? []).length, 3);
assert.match(elements.get('#modes').innerHTML, /<a href="equation-tower-battle\.html">雙人競賽<\/a>/);
assert.doesNotMatch(html, /<script src="equation-tower-battle\.js(?:\?[^"]*)?"|id="battle"/);
const battleHtml = fs.readFileSync(path.join(__dirname, '../learning-games/equation-tower-battle.html'), 'utf8');
assert.match(battleHtml, /id="battle"/);
assert.match(battleHtml, /<script src="equation-tower-core\.js(?:\?[^"]*)?"><\/script>\s*<script src="equation-tower-rock-effects\.js(?:\?[^"]*)?"><\/script>\s*<script src="equation-tower-battle\.js(?:\?[^"]*)?">/);
assert.match(battleHtml, /EquationTowerBattle\.mount\(document\.querySelector\("#battle"\)\)/);
assert.match(battleHtml, /href="\.\.\/math\.html#games"/);
assert.match(battleHtml, /href="equation-tower\.html"/);
assert.doesNotMatch(battleHtml, /id="game"|<iframe/);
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

const createBattle = (random = 0.999) => run(`var match = EquationTowerBattle.createMatch(() => ${random});`);
const battleAct = (side, action, arg) => run(`EquationTowerBattle.act(match, ${side}, ${JSON.stringify(action)}, ${JSON.stringify(arg)})`);
function battleMove(side, {from, take, flip, to}) {
  assert.equal(battleAct(side, "pick", `${from}-${take - 1}`), true);
  if (flip) assert.equal(battleAct(side, "flip"), true);
  assert.equal(battleAct(side, "place", `${to}`), true);
}
function solveBattle(side, optimal = true) {
  const route = read(`shortest(match.players[${side}].piles, match.players[${side}].level).moves`);
  if (!optimal) {
    battleMove(side, route[0]);
    assert.equal(battleAct(side, "undo"), true);
    assert.equal(run(`match.players[${side}].moves`), 1, "Undo keeps the number of moves attempted");
  }
  route.forEach(move => battleMove(side, move));
}

assert.equal(run('isGoal([[],[],[],["5","+2"]], {target:7,multiplications:1})'), false,
  "A late answer with the right value still needs the assigned multiplication count");
assert.equal(run('isGoal([[],[],[],["5","×2"]], {target:10,multiplications:1})'), true);

createBattle();
assert.equal(run(`(() => {
  const {level} = match.players[0];
  return [[String(level.target)], [String(level.target), "+1", "−1", "+2", "−2", "+3", "−3"]]
    .every(output => isGoal([[], [], [], output], level));
})()`), true, "The numeric goal admits both a short and a tall correct tower");
assert.doesNotMatch(battleHtml, /指定層數/);
const openingPlayers = read("match.players");
assert.notEqual(openingPlayers[0].level.target, openingPlayers[1].level.target, 'Opponents solve different numeric goals');
assert.notDeepEqual(openingPlayers[0].piles.flat().sort(), openingPlayers[1].piles.flat().sort(),
  'An opposing hand uses different cards even after ignoring their order');

const observedLayouts = new Set();
const schedulesBySeed = new Set();
for (const random of [0, 0.24, 0.5, 0.75, 0.999]) {
  createBattle(random);
  const questions = read("match.questions");
  assert.equal(questions.length, 17);
  const targets = questions.flatMap(q => q.hands.map(hand => hand.target));
  assert.equal(new Set(targets).size, 34, 'Both players get distinct targets throughout the match');
  schedulesBySeed.add(targets.join(','));
  assert(questions.slice(0, 3).every(q => q.minimum === 2));
  assert(questions.slice(3, 5).every(q => q.minimum === 3));
  assert.deepEqual(questions.slice(5, 7).map(q => q.multiplications), [1, 1]);
  assert.deepEqual(questions.slice(7).map(q => q.multiplications).sort(), [1, 1, 1, 1, 2, 2, 2, 2, 2, 2]);
  for (const [round, question] of questions.entries()) {
    const [left, right] = question.hands;
    assert(Math.abs(left.target - right.target) >= 3, 'Opposing targets are separated by at least three');
    assert.notEqual(left.piles.findIndex(pile => pile.length === 1), right.piles.findIndex(pile => pile.length === 1),
      'The single-block towers appear in different positions');
    const numberTower = hand => hand.piles.findIndex(pile => pile.some(tile => /^\d+$/.test(tile)));
    assert.notEqual(numberTower(left), numberTower(right), 'The starting numbers appear in different towers');
    for (const [side, {piles, multiplicationAttack}] of question.hands.entries()) {
      assert.equal(piles[3].length, 0);
      assert.deepEqual(piles.slice(0, 3).map(pile => pile.length).sort(), [1, 2, 2]);
      const tiles = piles.flat().sort();
      const other = question.hands[1 - side].piles.flat();
      assert(tiles.filter(tile => other.includes(tile)).length <= 2, 'At least three opposing tiles differ');
      assert.notEqual(tiles.find(tile => /^\d+$/.test(tile)), other.find(tile => /^\d+$/.test(tile)));
      if (round < 5) {
        assert(!tiles.some(tile => tile.startsWith('×')), 'The first five questions have no multiplication blocks');
        assert.equal(tiles.some(tile => tile.startsWith('−')), round >= 3, 'Subtraction follows the first three addition questions');
      }
      if (round >= 5 && round < 7) {
        assert.equal(tiles.filter(tile => tile.startsWith('×')).length, 1, 'The first multiplication questions offer one multiplication block');
      }
      observedLayouts.add(JSON.stringify(piles));
      if (round) assert.notDeepEqual(tiles, questions[round - 1].hands[side].piles.flat().sort());
      if (round < 7) {
        assert.equal(multiplicationAttack, undefined, 'No multiplication attacks during the warm-up and introduction');
      } else {
        assert.match(multiplicationAttack[1], /^×[23]$/);
        assert.equal(multiplicationAttack[1], question.hands[1 - side].multiplicationAttack[1]);
      }
    }
  }
}
assert(observedLayouts.size > 4, 'The generator varies the numeric blocks as well as their arrangement');
assert(schedulesBySeed.size > 1, 'Starting a new match can produce a different sequence of numeric targets');

createBattle();
const assignedStarts = read("match.players.map(player => player.piles)");
const freshStart = side => read(`match.questions[match.players[${side}].round].hands[${side}].piles`);
run(`
  for (const [round, question] of match.questions.entries()) {
    const {minimum, multiplications, hands} = question;
    for (const {target, piles, regularAttack, multiplicationAttack} of hands) {
      const level = {target, multiplications, rule: "flip"};
      if (shortest(piles, level, minimum)?.moves.length !== minimum) {
        throw Error("Invalid generated puzzle: " + target);
      }
      if (round < 3 && shortest(piles, {...level, rule: "bundle"}, 2)?.moves.length !== 2) {
        throw Error("An opening hand should be solvable without flipping");
      }
      if (regularAttack[1].startsWith("×")) throw Error("Regular attack exceeds multiplication limit");
      for (const [tower, attack] of [regularAttack, multiplicationAttack].filter(Boolean)) {
        const withAttack = copyPiles(piles);
        withAttack[tower].splice(1, 0, attack);
        if (shortest(withAttack, level, minimum + 1)?.moves.length !== minimum + 1) {
          throw Error("Invalid generated attack: " + target);
        }
        if (round < 3 && shortest(withAttack, {...level, rule: "bundle"}, 3)?.moves.length !== 3) {
          throw Error("An attacked opening hand should still be solvable without flipping");
        }
      }
    }
  }
`);

for (let game = 0; game < 3; game++) {
  const previous = read("match.players[0].piles");
  solveBattle(0, false);
  assert.notDeepEqual(read("match.players[0].piles"), previous, "The solver opens a fresh layout after every clear");
  assert.deepEqual(read("match.players[0].piles"), freshStart(0));
}
assert.deepEqual(read("match.players.map(p => [p.score, p.charge, p.pending, p.attacked])"), [
  [3, 2, 0, false], [0, 0, 1, false]
]);
solveBattle(0);
solveBattle(0);
assert.deepEqual(read("match.players.map(p => [p.score, p.charge, p.pending])"), [[7, 2, 0], [0, 0, 2]]);
assert.equal(run("match.players[0].feedback.attack"), "full");
assert.equal(run("match.players[0].feedback.attackStyle"), null, "A full queue doesn't launch a decorative attack");
assert.equal(run("match.players[0].feedback.title"), "精準出擊");
const opponentBoard = read("match.players[1].piles");
assert.deepEqual(opponentBoard, assignedStarts[1], "The other player can keep working on the original question");
assert.equal(battleAct(1, "pick", "0-0"), true);
assert.deepEqual(read("match.players[1].piles"), opponentBoard);
assert.equal(battleAct(1, "cancel"), true);
solveBattle(1);
assert.equal(run("match.players[1].attacked"), true);
assert.equal(run("match.players[1].pending"), 1);
assert.equal(run("match.players[1].piles.flat().length"), 6);
const [attackedTower, addedTile] = read("match.questions[1].hands[1].regularAttack");
assert.equal(run("match.players[1].attackTower"), attackedTower,
  "The landing cue identifies the precise tower even when two tiles have the same label");
const expectedAttack = freshStart(1);
expectedAttack[attackedTower].splice(1, 0, addedTile);
assert.deepEqual(read("match.players[1].piles"), expectedAttack, "An attack follows the recipient's layout without covering the top card");
solveBattle(1);
assert.equal(run("match.players[1].score"), 4, "The real attacked board still scores two points");
while (run("match.winner") === null) solveBattle(0);
assert.equal(run("match.players[0].score"), 17);
assert.equal(run("match.winner"), 0);
assert.equal(battleAct(1, "pick", "0-0"), false, "The game stops accepting moves after a win");

createBattle();
run("match.players[0].score=15");
solveBattle(0);
assert.equal(run("match.winner"), 0);
assert.equal(run("match.players[1].pending"), 1, "Crossing 17 still settles the earned attack");

createBattle();
for (let i = 0; i < 6; i++) solveBattle(1, false);
solveBattle(0);
assert.equal(run("match.players[1].round"), 6);
assert.equal(run("match.players[1].pending"), 1);
solveBattle(1);
assert.equal(run("match.players[1].round"), 7);
assert.equal(run("match.players[1].attacked"), true);
const lateStarter = freshStart(1).flat();
const lateCards = read("match.players[1].piles.flat()");
for (const card of lateStarter) {
  const index = lateCards.indexOf(card);
  assert.notEqual(index, -1);
  lateCards.splice(index, 1);
}
assert.equal(lateCards.length, 1);
assert.match(lateCards[0], /^×[23]$/, "An incoming attack is a multiplication block when opening question 8");

solveBattle(1);
assert.equal(run("match.players[1].round"), 8);
assert.equal(run("match.players[1].attacked"), false, "A late question stays ordinary when nothing is queued");
assert.equal(run("match.players[1].attackTower"), null, "A question without a queued attack has no landing cue");
assert.equal(run("match.players[1].piles.flat().length"), 5);
assert(["1", "2"].includes(String(run("match.players[1].level.multiplications"))),
  "Late questions require multiplication even when no opponent attack is pending");

createBattle();
for (const [sample, style] of [[0.05, "boulder"], [0.45, "shower"], [0.95, "rings"]]) {
  run(`match.random = () => ${sample}`);
  if (run("match.players[1].pending") === 2) {
    solveBattle(1);
    assert.equal(run("match.players[1].attackStyle"), "boulder", "An attack lands with the first queued style");
  }
  solveBattle(0);
  assert.equal(run("match.players[0].feedback.attackStyle"), style, "Each successful attack draws a rock effect");
}
for (const style of ["shower", "rings"]) {
  solveBattle(1);
  assert.equal(run("match.players[1].attackStyle"), style, "The same style replays when that block lands");
}
solveBattle(1);
assert.equal(run("match.players[1].attackStyle"), null, "A normal deal clears the previous landing's style");

createBattle();
for (let i = 0; i < 6; i++) solveBattle(1, false);
const incomingKinds = [];
for (let attack = 0; attack < 3; attack++) {
  solveBattle(0);
  solveBattle(1, false);
  const currentTiles = read("match.players[1].piles.flat()");
  for (const tile of freshStart(1).flat()) {
    const index = currentTiles.indexOf(tile);
    assert.notEqual(index, -1);
    currentTiles.splice(index, 1);
  }
  assert.equal(currentTiles.length, 1);
  incomingKinds.push(currentTiles[0][0]);
}
assert.deepEqual(incomingKinds.slice(0, 2), ["×", "×"]);
assert.match(incomingKinds[2], /^[+−]$/, "The third late attack switches to addition or subtraction");
assert.deepEqual(read("match.players.map(player => player.multiplicationUsed)"), [0, 2]);
createBattle();
assert.deepEqual(read("match.players.map(player => player.multiplicationUsed)"), [0, 0], "Restart restores both multiplication allowances");


const tapEvents = new Map();
const targets = [0, 1].map(side => ({side, closest() { return this; }}));
const root = {
  contains(control) { return targets.includes(control); },
  addEventListener(type, handler) { tapEvents.set(type, handler); }
};
const taps = [];
browser.tapRoot = root;
browser.tapAction = (control, keyboard) => taps.push([control.side, keyboard]);
browser.window.PointerEvent = function PointerEvent() {};
document.elementFromPoint = x => targets[Number(x > 100)];
run("bindTowerTaps(tapRoot, 'button', tapAction)");
const pointer = (id, side, x = side ? 150 : 50) => ({
  pointerId: id, pointerType: "touch", isPrimary: side === 0,
  target: targets[side], button: 0, clientX: x, clientY: 50
});
tapEvents.get("pointerdown")(pointer(10, 0));
tapEvents.get("pointerdown")(pointer(11, 1));
listeners.get("windowpointerup")(pointer(11, 1));
listeners.get("windowpointerup")(pointer(10, 0));
tapEvents.get("click")({...pointer(10, 0), detail: 1});
assert.deepEqual(taps, [[1, false], [0, false]], "Both fingers activate once, including the second touch");
tapEvents.get("pointerdown")(pointer(12, 0));
listeners.get("windowpointermove")(pointer(12, 0, 80));
listeners.get("windowpointerup")(pointer(12, 0));
tapEvents.get("pointerdown")(pointer(13, 1));
listeners.get("windowpointercancel")(pointer(13, 1));
listeners.get("windowpointerup")(pointer(13, 1));
tapEvents.get("click")({target: targets[1], detail: 0});
assert.deepEqual(taps, [[1, false], [0, false], [1, true]], "Moving or cancelling a finger does not act, and keyboard activation works");

const drags = [];
browser.dragHandlers = {
  start(control) { drags.push(['start', control.side]); return {side: control.side}; },
  move(drag, event) { drags.push(['move', drag.side, event.clientX]); },
  end(drag, event) { drags.push(['end', drag.side, event?.clientX ?? null]); }
};
run("bindTowerTaps(tapRoot, 'button', tapAction, dragHandlers)");
tapEvents.get("pointerdown")(pointer(30, 0));
tapEvents.get("pointerdown")(pointer(31, 1));
listeners.get("windowpointermove")(pointer(30, 0, 80));
listeners.get("windowpointermove")(pointer(31, 1, 180));
listeners.get("windowpointerup")(pointer(31, 1, 185));
listeners.get("windowpointerup")(pointer(30, 0, 85));
assert.deepEqual(drags, [
  ['start', 0], ['move', 0, 80], ['start', 1], ['move', 1, 180], ['end', 1, 185], ['end', 0, 85]
], "Two drags retain separate starts, positions, and releases");
tapEvents.get("pointerdown")(pointer(32, 0));
listeners.get("windowpointermove")(pointer(32, 0, 80));
listeners.get("windowpointercancel")(pointer(32, 0));
listeners.get("windowpointerup")(pointer(32, 0, 85));
assert.deepEqual(drags.at(-1), ['end', 0, null], "A cancelled drag never sends a drop position");
assert.equal(taps.length, 3, "Drag releases do not also activate the tap handler");

createBattle();
const startingDrag = read("match.players[0].piles");
const fromDrag = startingDrag.findIndex(pile => pile.length === 2);
assert.equal(battleAct(0, "drag", {to: fromDrag, pick: {from: fromDrag, take: 2, flip: false}}), false);
assert.deepEqual(read("match.players[0].piles"), startingDrag);
assert.equal(run("match.players[0].moves"), 0);
assert.equal(battleAct(0, "drag", {to: 3, pick: {from: fromDrag, take: 2, flip: true}}), true);
assert.deepEqual(read("match.players[0].piles[3]"), startingDrag[fromDrag].slice().reverse());
assert.equal(run("match.players[0].moves"), 1, "A dragged stack counts as one move");
console.log("Verified fair puzzles, late multiplication, scoring, queued attacks, and independent simultaneous taps and drags.");

const EquationTowerBattle = (() => {
  const winningScore = 17;
  const queueLimit = 2;
  const multiplicationLimit = 2;
  const finishNames = ["神步破關", "完美疊塔", "精準出擊"];
  const standardTiles = ["5", "×4", "×3", "+1", "+2"];
  // [target, height, minimum, regular recipes, multiplication recipes, required × count, starting tiles]
  // Recipes are [source tower, tile] pairs in starting family order.
  const additionTiles = ["5", "+4", "+3", "+1", "+2"];
  const additionQuestions = [
    [11, 3, 2, [[0, "+5"], [1, "+5"]], undefined, undefined, additionTiles],
    [12, 3, 2, [[0, "+6"], [1, "+6"]], undefined, undefined, additionTiles],
    [10, 3, 2, [[0, "+2"], [1, "+2"]], undefined, undefined, ["6", "+3", "+1", "+2", "+4"]]
  ];
  const subtractionQuestions = [
    [5, 4, 3, [[1, "−3"], [0, "+2"]], undefined, undefined, ["5", "+4", "−3", "+1", "+2"]],
    [7, 4, 3, [[1, "−2"], [0, "+3"]], undefined, undefined, ["5", "+4", "−2", "+1", "+3"]]
  ];
  const firstMultiplicationTiles = ["5", "×4", "−3", "+1", "+2"];
  const firstMultiplicationQuestions = [
    [19, 4, 3, [[0, "+2"], [1, "+2"]], undefined, 1, firstMultiplicationTiles],
    [20, 5, 3, [[0, "+2"], [0, "+2"]], undefined, 1, firstMultiplicationTiles]
  ];
  const lateQuestions = [
    [13, 3, 3, [[0, "+1"], [1, "+1"]], [[0, "×2"], [1, "×2"]], 1],
    [9, 3, 4, [[0, "+4"], [1, "+4"]], [[0, "×3"], [1, "×3"]], 1],
    [26, 4, 3, [[0, "+2"], [1, "+2"]], [[0, "×3"], [1, "×3"]], 2],
    [27, 5, 3, [[0, "+2"], [0, "+2"]], [[1, "×3"], [1, "×3"]], 2],
    [25, 5, 3, [[0, "+2"], [0, "−4"]], [[1, "×2"], [1, "×2"]], 2],
    [21, 5, 4, [[0, "+5"], [0, "+2"]], [[0, "×2"], [1, "×2"]], 2],
    [29, 4, 4, [[0, "+1"], [1, "+1"]], [[0, "×2"], [1, "×2"]], 2],
    [30, 5, 4, [[0, "+4"], [0, "+2"]], [[0, "×2"], [1, "×2"]], 2]
  ];

  // Scaling the number and every additive operand leaves the legal move graph
  // unchanged and scales every valid answer, including on attacked boards.
  function scaleTile(tile, scale) {
    if (tile.startsWith("×")) return tile;
    if (isNumber(tile)) return String(Number(tile) * scale);
    return tile[0] + Number(tile.slice(1)) * scale;
  }

  function drawVariant(template, usedTargets, random, reservedTargets, maxScale) {
    const [target] = template;
    const scales = [1, 2, 3].filter(scale => {
      const answer = target * scale;
      return scale <= maxScale && answer <= 99 && !usedTargets.has(answer)
        && (scale === 1 || !reservedTargets.has(answer));
    });
    if (!scales.length) throw new Error("No unused competition target");
    const scale = scales[Math.floor(random() * scales.length)];
    usedTargets.add(target * scale);
    return {template, scale};
  }

  function createQuestions(random) {
    const usedTargets = new Set();
    const templates = [...additionQuestions, ...subtractionQuestions, ...firstMultiplicationQuestions, ...lateQuestions];
    const reservedTargets = new Set(templates.map(([target]) => target));
    const draw = (template, maxScale = 3) => drawVariant(template, usedTargets, random, reservedTargets, maxScale);
    // All templates keep their base target available. Draw the ones that need
    // two variants first, while their second targets are also available.
    const late = [
      ...lateQuestions.filter(template => template[5] === 1).flatMap(template => [draw(template), draw(template)]),
      ...lateQuestions.filter(template => template[5] === 2).map(template => draw(template))
    ];
    const early = [
      ...shuffle(additionQuestions, random), ...shuffle(subtractionQuestions, random), ...firstMultiplicationQuestions
    ].map(template => draw(template, 2));

    let previous = null;
    return [...early, ...shuffle(late, random)].map(({template, scale}) => {
      const [baseTarget, height, minimum, regularRecipes, multiplicationRecipes, multiplications, tiles = standardTiles] = template;
      const [number, operator, second, third, fourth] = tiles.map(tile => scaleTile(tile, scale));
      const startingFamilies = [
        [[number, operator], [second, third], [fourth], []],
        [[fourth, third], [number, operator], [second], []]
      ];
      const families = shuffle([0, 1], random);
      const layouts = families.map((family, side) => {
        let first = random() < 0.5 ? 1 : 0;
        const last = previous?.layouts[side];
        if (previous?.tiles === tiles && previous.scale === scale && last.family === family && last.towerOrder[0] === first) {
          first = 1 - first;
        }
        const towerOrder = [first, 1 - first, 2, 3];
        const piles = towerOrder.map(source => startingFamilies[family][source]);
        return {family, towerOrder, piles};
      });
      previous = {scale, layouts, tiles};
      return {
        target: baseTarget * scale, height, minimum, multiplications, layouts,
        regularRecipes: regularRecipes.map(([source, tile]) => [source, scaleTile(tile, scale)]),
        multiplicationRecipes
      };
    });
  }

  function openQuestion(match, player) {
    const question = match.questions[player.round];
    const {target, height, minimum, multiplications, regularRecipes, multiplicationRecipes} = question;
    const attacked = player.pending > 0;
    const {family, towerOrder, piles: start} = question.layouts[player.side];
    const piles = copyPiles(start);
    if (attacked) {
      const useMultiplication = multiplicationRecipes && player.multiplicationUsed < multiplicationLimit;
      const [source, tile] = (useMultiplication ? multiplicationRecipes : regularRecipes)[family];
      if (useMultiplication) player.multiplicationUsed++;
      player.pending--;
      piles[towerOrder.indexOf(source)].splice(1, 0, tile);
    }
    Object.assign(player, {
      level: {target, height, multiplications, rule: "flip", minimum: minimum + Number(attacked)},
      piles, attacked, moves: 0, pick: null, history: []
    });
  }

  function createMatch(random = Math.random) {
    const players = ["橘咪咪", "白奶油"].map((name, side) => ({
      name, side, round: 0, score: 0, charge: 0, pending: 0, multiplicationUsed: 0, feedback: null
    }));
    const match = {players, questions: createQuestions(random), random, winner: null};
    players.forEach(player => openQuestion(match, player));
    return match;
  }

  function finishQuestion(match, index) {
    const player = match.players[index];
    const opponent = match.players[1 - index];
    const optimal = player.moves === player.level.minimum;
    const points = optimal ? 2 : 1;
    const progress = optimal ? 100 : 34;
    player.score += points;
    player.charge += progress;
    let attack = null;
    if (player.charge >= 100) {
      player.charge -= 100;
      attack = opponent.pending === queueLimit ? "full" : "sent";
      if (attack === "sent") opponent.pending++;
    }
    player.feedback = {
      title: optimal ? finishNames[Math.floor(match.random() * finishNames.length)] : "一般過關",
      points, progress, attack
    };
    if (player.score >= winningScore) {
      match.winner = index;
    } else {
      player.round++;
      openQuestion(match, player);
    }
  }

  function place(match, index, to) {
    const player = match.players[index];
    const pick = player.pick;
    if (!pick) return false;
    const move = makeMove(pick.from, pick.take, to, pick.flip);
    const next = shifted(player.piles, player.level.rule, move);
    if (!next) return false;
    player.history.push(player.piles);
    player.piles = next;
    player.moves++;
    player.pick = null;
    if (isGoal(next, player.level)) finishQuestion(match, index);
    return true;
  }

  function act(match, index, action, value) {
    if (match.winner !== null) return false;
    const player = match.players[index];
    const pick = player.pick;
    switch (action) {
      case "pick": {
        const [from, row] = value.split("-").map(Number);
        const take = row + 1;
        if (!Number.isInteger(take) || take < 1 || take > (player.piles[from]?.length ?? 0)) return false;
        if (pick && (pick.from !== from || (pick.flip && take <= pick.take))) return place(match, index, from);
        player.pick = pick?.take === take ? null : {from, take, flip: false};
        return true;
      }
      case "place":
        return place(match, index, Number(value));
      case "flip":
        if (!pick || pick.take < 2) return false;
        pick.flip = !pick.flip;
        return true;
      case "cancel":
        if (!pick) return false;
        player.pick = null;
        return true;
      case "undo":
        if (!player.history.length) return false;
        player.piles = player.history.pop();
        player.pick = null;
        return true;
      default:
        return false;
    }
  }

  function control(label, action, value = "", attrs = "") {
    return `<button type="button" data-battle-action="${action}" data-value="${value}" ${attrs}>${label}</button>`;
  }

  function boardMarkup(player, locked) {
    const {piles, pick, level, history, moves} = player;
    const towers = piles.map((pile, from) => {
      const goal = from === piles.length - 1;
      const name = goal ? "出貨塔" : "ABC"[from];
      const group = pick?.from === from ? pick.take : 0;
      const cards = pile.map((tile, row) => {
        const selected = row < group;
        const kind = tileKind(tile);
        return control(labelTile(tile), "pick", `${from}-${row}`,
          `class="tile${selected ? " selected" : ""}${tile.length > 2 ? " tile-long" : ""}" data-kind="${kind}" aria-pressed="${selected}" aria-label="${name}第 ${row + 1} 張 ${labelTile(tile)}"${locked ? " disabled" : ""}`);
      });
      if (group && pick.flip) cards.splice(0, group, ...cards.slice(0, group).reverse());
      const canPlace = !locked && pick && (pick.from !== from || pick.flip);
      const drop = pick?.from === from && pick.flip ? "原地翻轉" : "放這裡";
      return `<section class="battle-tower${goal ? " battle-goal" : ""}" aria-label="${name}" data-battle-action="place" data-value="${from}">
        <h4>${name}</h4><div class="battle-stack">${cards.join("")}</div>
        ${control(drop, "place", from, `class="battle-place" aria-label="${name}，${drop}"${canPlace ? "" : " disabled"}`)}
      </section>`;
    });
    const output = piles.at(-1);
    const value = valueOf(output);
    const multiplicationStatus = level.multiplications === undefined ? "" : `・已用 ${countMultiplications(output)} 個 ×`;
    const readout = output.length
      ? `${output.length} 層${value === null ? "・頂牌須是數字，下面接運算牌" : `・目前算出 ${value}`}${multiplicationStatus}`
      : "出貨塔目前是空的";
    return `<div class="battle-target" aria-label="本題任務">
        <p>第 ${player.round + 1} 題</p><p>目標 <strong>${level.target}</strong></p>
        <p><strong>${level.height}</strong> 層</p>
        ${level.multiplications === undefined ? "" : `<p>用 <strong>${level.multiplications}</strong> 個 ×</p>`}
        <p><strong>${moves}</strong> 步</p>
      </div>
      <div class="battle-towers">${towers.join("")}</div>
      <p class="battle-readout">${readout}</p>
      <div class="battle-controls" aria-label="盤面操作">
        ${control("翻轉", "flip", "", `class="basic" aria-pressed="${Boolean(pick?.flip)}"${!locked && pick?.take > 1 ? "" : " disabled"}`)}
        ${control("取消選取", "cancel", "", `class="basic"${!locked && pick ? "" : " disabled"}`)}
        ${control("復原", "undo", "", `class="basic"${!locked && history.length ? "" : " disabled"}`)}
      </div>`;
  }

  function mount(root) {
    let match = createMatch();
    root.innerHTML = `<header class="battle-header">
      <div><h1>方程式塔｜雙人競賽</h1><p>點牌選取，再點目的塔。先達 ${winningScore} 分獲勝。</p></div>
      <div class="battle-actions">
        <button type="button" class="basic" id="battle-music-toggle" aria-label="背景音樂" aria-pressed="false">音樂：關</button>
        <button type="button" class="basic" id="battle-rules-open" aria-haspopup="dialog">遊戲規則</button>
        ${control("重新比賽", "restart", "", 'class="basic"')}
      </div>
    </header>
    <p class="battle-result" role="status" tabindex="-1" hidden></p>
    <div class="battle-players">${match.players.map((player, index) => `<article class="battle-player" data-player="${index}">
      <h3>${player.name}</h3>
      <div class="battle-hud"></div>
      <p class="battle-feedback" aria-live="polite"></p>
      <div class="battle-board" tabindex="-1" aria-label="${player.name}的盤面"></div>
    </article>`).join("")}<div class="battle-effects" aria-hidden="true"></div></div>
    <audio src="equation-tower-battle-music.wav" loop preload="none"></audio>`;

    const panels = Array.from(root.querySelectorAll("[data-player]"), panel => ({
      hud: panel.querySelector(".battle-hud"),
      feedback: panel.querySelector(".battle-feedback"),
      board: panel.querySelector(".battle-board")
    }));
    const result = root.querySelector(".battle-result");
    const effects = root.querySelector(".battle-effects");
    const music = root.querySelector("audio");
    const musicToggle = root.querySelector("#battle-music-toggle");
    const setText = (node, message) => {
      if (node.textContent !== message) node.textContent = message;
    };
    const updateMusicToggle = () => {
      musicToggle.setAttribute("aria-pressed", String(!music.paused));
      setText(musicToggle, music.paused ? "音樂：關" : "音樂：開");
    };
    music.addEventListener("play", updateMusicToggle);
    music.addEventListener("pause", updateMusicToggle);
    music.addEventListener("error", () => music.pause());
    musicToggle.addEventListener("click", () => {
      if (music.paused) {
        music.play().catch(updateMusicToggle);
      } else {
        music.pause();
      }
    });

    function showAttack(index) {
      const block = document.createElement("span");
      block.className = "battle-attack";
      block.dataset.sender = index;
      effects.append(block);
      // The shared reduced-motion styles also disable animationend.
      setTimeout(() => block.remove(), 650);
    }

    function renderHud(index) {
      const {hud, feedback} = panels[index];
      const {score, charge, attacked, pending, multiplicationUsed, name, feedback: notice} = match.players[index];
      hud.innerHTML = `<p class="battle-points"><strong>${score}</strong>／${winningScore} 分</p>
      <div class="battle-charge">
        <span>攻擊進度 <strong>${charge}%</strong></span>
        <progress max="100" value="${charge}" aria-label="${name}的攻擊進度"></progress>
      </div>
      <p class="battle-queue" aria-live="polite">本題 ${attacked ? "＋1" : "0"}・待落 ${pending}／${queueLimit}・乘法加塊 ${multiplicationUsed}／${multiplicationLimit}</p>`;
      const message = notice ? [
        `${notice.title}！＋${notice.points} 分・攻擊進度＋${notice.progress}%`,
        notice.attack === "sent" ? "送出 1 塊" : notice.attack === "full" ? "對手待落已滿" : ""
      ].filter(Boolean).join("・") : "";
      setText(feedback, message);
    }
    function renderBoard(index, focus) {
      const {board} = panels[index];
      board.innerHTML = boardMarkup(match.players[index], match.winner !== null);
      if (focus) {
        (board.querySelector(focus) ?? board).focus({preventScroll: true});
      }
    }
    function renderAll() {
      panels.forEach((_, index) => {
        renderHud(index);
        renderBoard(index, null);
      });
    }

    const cancelTaps = bindTowerTaps(root, "[data-battle-action]", (button, keyboard) => {
      const {battleAction, value} = button.dataset;
      if (battleAction === "restart") {
        cancelTaps();
        effects.replaceChildren();
        match = createMatch();
        result.hidden = true;
        setText(result, "");
        renderAll();
        if (keyboard) panels[0].board.focus({preventScroll: true});
        return;
      }
      const index = Number(button.closest("[data-player]").dataset.player);
      const player = match.players[index];
      const previousRound = player.round;
      const previousPending = match.players[1 - index].pending;
      if (!act(match, index, battleAction, value)) return;
      const attackSent = match.players[1 - index].pending > previousPending;
      if (attackSent) showAttack(index);
      if (match.winner !== null) {
        cancelTaps();
        setText(result, `${player.name}獲勝！${match.players.map(side => `${side.name} ${side.score} 分`).join("・")}`);
        result.hidden = false;
        renderAll();
        if (keyboard) result.focus({preventScroll: true});
        return;
      }
      renderHud(index);
      // Updating the other player's queue never replaces their playfield.
      if (attackSent) renderHud(1 - index);
      const maintainFocus = player.round === previousRound && player.pick;
      const focus = keyboard
        ? maintainFocus && (battleAction === "pick" || battleAction === "flip")
          ? `[data-battle-action="${battleAction}"][data-value="${value}"]`
          : ".battle-board"
        : null;
      renderBoard(index, focus);
    });
    renderAll();
  }

  return {createMatch, act, mount};

})();

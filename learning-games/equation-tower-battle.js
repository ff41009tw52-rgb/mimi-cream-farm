const EquationTowerBattle = (() => {
  const winningScore = 17;
  const queueLimit = 2;
  const finishNames = ["神步破關", "完美疊塔", "精準出擊"];
  const startingPiles = [["5", "×3"], ["+2", "×4"], ["+1"], []];
  // [target, height, ordinary minimum, affected source tower, operation]
  const questionBank = [
    [16, 3, 2, 0, "+1"], [23, 4, 2, 0, "+1"], [11, 3, 3, 0, "+1"],
    [29, 4, 3, 0, "+1"], [18, 4, 3, 0, "+1"], [24, 5, 3, 0, "+1"],
    [21, 5, 3, 0, "+1"], [26, 4, 3, 0, "+1"], [19, 4, 4, 0, "+1"],
    [17, 3, 2, 0, "+2"], [27, 5, 4, 0, "+2"], [30, 5, 4, 0, "+3"],
    [10, 4, 4, 0, "+3"], [25, 5, 4, 0, "+3"], [12, 4, 4, 0, "+5"],
    [15, 5, 4, 0, "+6"], [13, 3, 2, 1, "+2"], [22, 3, 2, 1, "+2"],
    [14, 4, 3, 1, "+2"]
  ];

  function openQuestion(match, player) {
    const [target, height, minimum, tower, tile] = match.questions[player.round];
    const attacked = player.pending > 0;
    const piles = copyPiles(startingPiles);
    if (attacked) {
      player.pending--;
      piles[tower].splice(1, 0, tile);
    }
    Object.assign(player, {
      level: {target, height, rule: "flip", minimum: minimum + Number(attacked)},
      piles, attacked, moves: 0, pick: null, history: []
    });
  }

  function createMatch(random = Math.random) {
    const players = ["橘咪咪", "白奶油"].map(name => ({
      name, round: 0, score: 0, charge: 0, pending: 0, feedback: null
    }));
    const match = {players, questions: shuffle(questionBank, random), random, winner: null};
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

  // Native click synthesis can omit the second finger. Physical taps are
  // dispatched on pointerup for every contact; click handles keyboard/AT.
  function bindTaps(root, selector, activate) {
    const contacts = new Map();
    const controlAt = target => {
      const control = target?.closest?.(selector);
      return control && !control.disabled && root.contains(control) ? control : null;
    };
    const withinTap = (press, event) => Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 12;
    root.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      const control = controlAt(event.target);
      if (control) contacts.set(event.pointerId, {control, x: event.clientX, y: event.clientY});
    });
    window.addEventListener("pointermove", event => {
      const press = contacts.get(event.pointerId);
      if (press && !withinTap(press, event)) contacts.delete(event.pointerId);
    });
    window.addEventListener("pointercancel", event => contacts.delete(event.pointerId));
    window.addEventListener("pointerup", event => {
      const press = contacts.get(event.pointerId);
      contacts.delete(event.pointerId);
      if (press && withinTap(press, event) &&
          controlAt(document.elementFromPoint(event.clientX, event.clientY)) === press.control) {
        activate(press.control, false);
      }
    });
    root.addEventListener("click", event => {
      if (event.detail !== 0 || event.pointerType) return;
      const control = controlAt(event.target);
      if (control) activate(control, true);
    });
    return () => contacts.clear();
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
          `class="tile${selected ? " selected" : ""}" data-kind="${kind}" aria-pressed="${selected}" aria-label="${name}第 ${row + 1} 張 ${labelTile(tile)}"${locked ? " disabled" : ""}`);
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
    const readout = output.length
      ? `${output.length} 層${value === null ? "・頂牌須是數字，下面接運算牌" : `・目前算出 ${value}`}`
      : "出貨塔目前是空的";
    return `<div class="battle-target" aria-label="本題任務">
        <p>第 ${player.round + 1} 題</p><p>目標 <strong>${level.target}</strong></p>
        <p><strong>${level.height}</strong> 層</p><p><strong>${moves}</strong> 步</p>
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
      <div><h2 tabindex="-1">雙人競賽</h2><p>點牌選取，再點目的塔。先達 ${winningScore} 分獲勝。</p></div>
      ${control("重新比賽", "restart", "", 'class="basic"')}
    </header>
    <p class="battle-result" role="status" tabindex="-1" hidden></p>
    <div class="battle-players">${match.players.map((player, index) => `<article class="battle-player" data-player="${index}">
      <h3>${player.name}</h3>
      <div class="battle-hud"></div>
      <p class="battle-feedback" aria-live="polite"></p>
      <div class="battle-board" tabindex="-1" aria-label="${player.name}的盤面"></div>
    </article>`).join("")}</div>`;

    const panels = Array.from(root.querySelectorAll("[data-player]"), panel => ({
      hud: panel.querySelector(".battle-hud"),
      feedback: panel.querySelector(".battle-feedback"),
      board: panel.querySelector(".battle-board")
    }));
    const result = root.querySelector(".battle-result");
    const setText = (node, message) => {
      if (node.textContent !== message) node.textContent = message;
    };
    function renderHud(index) {
      const {hud, feedback} = panels[index];
      const {score, charge, attacked, pending, name, feedback: notice} = match.players[index];
      hud.innerHTML = `<p class="battle-points"><strong>${score}</strong>／${winningScore} 分</p>
      <div class="battle-charge">
        <span>攻擊進度 <strong>${charge}%</strong></span>
        <progress max="100" value="${charge}" aria-label="${name}的攻擊進度"></progress>
      </div>
      <p class="battle-queue" aria-live="polite">本題 ${attacked ? "＋1" : "0"}・待落 ${pending}／${queueLimit}</p>`;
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

    const cancelTaps = bindTaps(root, "[data-battle-action]", (button, keyboard) => {
      const {battleAction, value} = button.dataset;
      if (battleAction === "restart") {
        cancelTaps();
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
      if (match.players[1 - index].pending !== previousPending) renderHud(1 - index);
      const maintainFocus = player.round === previousRound && player.pick;
      const focus = keyboard
        ? maintainFocus && (battleAction === "pick" || battleAction === "flip")
          ? `[data-battle-action="${battleAction}"][data-value="${value}"]`
          : ".battle-board"
        : null;
      renderBoard(index, focus);
    });
    renderAll();
    return {cancelTaps};
  }

  return {createMatch, act, bindTaps, mount};

})();

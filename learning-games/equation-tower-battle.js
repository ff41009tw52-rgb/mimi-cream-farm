const EquationTowerBattle = (() => {
  const winningScore = 17;
  const queueLimit = 2;
  const multiplicationLimit = 2;
  const finishNames = ["神步破關", "完美疊塔", "精準出擊"];
  // [start pitch, end pitch, volume, duration in seconds, optional delay]
  const cueSounds = {
    clear: [[510, 390, .09, .10]],
    optimal: [[570, 465, .11, .12], [850, 655, .07, .11, .045]],
    send: [[260, 760, .055, .22]],
    land: [[180, 95, .10, .12], [320, 170, .045, .08]]
  };
  // Each hand lists the target, tiles in 2-2-1 order, and the tower and tile
  // for each attack. Both hands in a pair share the same minimum step count.
  const additionPairs = [
    [[21, ["+4", "+5", "8", "+9", "+1"], [1, "+8"]],
      [17, ["+2", "+9", "7", "+8", "+6"], [1, "+1"]]],
    [[10, ["+1", "+1", "2", "+5", "+3"], [1, "+4"]],
      [13, ["3", "+6", "+4", "+2", "+9"], [0, "+8"]]],
    [[20, ["9", "+3", "+2", "+9", "+1"], [1, "+8"]],
      [16, ["2", "+9", "+5", "+7", "+8"], [0, "+7"]]]
  ];
  const subtractionPairs = [
    [[7, ["+5", "−3", "+1", "+7", "4"], [0, "+2"]],
      [15, ["+5", "+6", "+8", "−1", "3"], [1, "+1"]]],
    [[12, ["+1", "−1", "4", "+3", "+4"], [1, "+2"]],
      [1, ["+3", "−5", "2", "+4", "+6"], [1, "−2"]]]
  ];
  // [minimum, required multiplication count, pair of hands]
  const introductoryMultiplication = [
    [3, 1, [[23, ["8", "+5", "−5", "+3", "×4"], [0, "−2"]],
      [19, ["+1", "×2", "−2", "10", "+6"], [0, "+1"]]]],
    [3, 1, [[31, ["×4", "+5", "−3", "+4", "10"], [1, "+1"]],
      [28, ["3", "+5", "+6", "×4", "−4"], [1, "+9"]]]]
  ];
  const latePairs = [
    [3, 1, [[8, ["×5", "+7", "×2", "10", "−1"], [1, "+4"], [1, "×2"]],
      [29, ["8", "+5", "−8", "×5", "×3"], [0, "−6"], [0, "×2"]]]],
    [3, 1, [[24, ["×5", "+6", "×3", "9", "+5"], [1, "+2"], [1, "×3"]],
      [47, ["8", "+7", "+2", "×4", "×5"], [0, "+3"], [0, "×3"]]]],
    [4, 1, [[18, ["×5", "×4", "+2", "4", "−8"], [1, "−6"], [1, "×2"]],
      [53, ["+3", "10", "+7", "×5", "×2"], [0, "+9"], [0, "×2"]]]],
    [4, 1, [[42, ["+2", "10", "×3", "×4", "+6"], [0, "+5"], [0, "×3"]],
      [27, ["×4", "×2", "5", "+4", "+3"], [1, "+5"], [1, "×3"]]]],
    [3, 2, [[33, ["3", "×4", "×3", "+2", "+7"], [0, "+7"], [0, "×3"]],
      [38, ["×2", "7", "+5", "×4", "+1"], [0, "+10"], [0, "×3"]]]],
    [3, 2, [[51, ["+4", "−1", "×2", "8", "×3"], [0, "+4"], [1, "×2"]],
      [26, ["+2", "3", "×2", "×4", "+7"], [0, "+2"], [1, "×2"]]]],
    [3, 2, [[41, ["×3", "3", "+2", "×4", "+3"], [1, "+2"], [1, "×3"]],
      [11, ["+2", "−3", "2", "×5", "×2"], [1, "−3"], [0, "×3"]]]],
    [4, 2, [[43, ["2", "×5", "×4", "+4", "+5"], [0, "+2"], [0, "×2"]],
      [70, ["×4", "4", "+6", "×5", "+3"], [1, "+6"], [0, "×2"]]]],
    [4, 2, [[54, ["×5", "+5", "−6", "6", "×2"], [1, "+10"], [1, "×3"]],
      [45, ["×4", "5", "+2", "+4", "×5"], [0, "−7"], [0, "×3"]]]],
    [4, 2, [[48, ["×3", "+7", "5", "+7", "×4"], [1, "+1"], [1, "×2"]],
      [14, ["+3", "×2", "×4", "10", "−4"], [0, "+1"], [1, "×2"]]]]
  ];

  // Scaling additive operands and the number scales all answers and preserves
  // the number of moves on both the starting and attacked boards.
  function doubleTile(tile) {
    if (tile.startsWith("×")) return tile;
    if (isNumber(tile)) return String(Number(tile) * 2);
    return tile[0] + Number(tile.slice(1)) * 2;
  }

  function createQuestions(random) {
    const rounds = [
      ...shuffle(additionPairs, random).map(pair => [2, undefined, pair]),
      ...shuffle(subtractionPairs, random).map(pair => [3, undefined, pair]),
      ...introductoryMultiplication,
      ...shuffle(latePairs, random)
    ];
    // Every unscaled target belongs to exactly one hand and stays available.
    const reservedTargets = new Set(rounds.flatMap(([, , pair]) => pair.map(([target]) => target)));
    const usedTargets = new Set();
    return rounds.map(([minimum, multiplications, pair]) => {
      const variants = pair.map(([target, tiles, regularAttack, multiplicationAttack]) => {
        const options = [{target, tiles, regularAttack, multiplicationAttack}];
        const doubledTarget = target * 2;
        if (multiplicationAttack && doubledTarget <= 99 && !reservedTargets.has(doubledTarget) && !usedTargets.has(doubledTarget)) {
          const [tower, tile] = regularAttack;
          options.push({
            target: doubledTarget, tiles: tiles.map(doubleTile),
            regularAttack: [tower, doubleTile(tile)], multiplicationAttack
          });
        }
        return options;
      });
      const pairs = variants[0].flatMap(left => variants[1]
        .filter(right => Math.abs(left.target - right.target) >= 3
          && left.tiles.find(isNumber) !== right.tiles.find(isNumber)
          && left.tiles.filter(tile => right.tiles.includes(tile)).length <= 2
          && right.tiles.filter(tile => left.tiles.includes(tile)).length <= 2)
        .map(right => [left, right]));
      const dealt = shuffle(pairs[Math.floor(random() * pairs.length)], random);
      const [leftNumber, rightNumber] = dealt.map(hand => Math.floor(hand.tiles.findIndex(isNumber) / 2));
      const leftOrder = shuffle([0, 1, 2], random);
      const [a, b, c] = shuffle([0, 1, 2], random);
      // Across three rotations, each of the two positions can rule out one.
      const rightOrder = [[a, b, c], [b, c, a], [c, a, b]].find(order =>
        order.indexOf(2) !== leftOrder.indexOf(2) && order.indexOf(rightNumber) !== leftOrder.indexOf(leftNumber));
      const hands = dealt.map((hand, side) => {
        const stacks = [hand.tiles.slice(0, 2), hand.tiles.slice(2, 4), hand.tiles.slice(4)];
        const order = side === 0 ? leftOrder : rightOrder;
        const [regularSource, regularTile] = hand.regularAttack;
        const [multiplicationSource, multiplicationTile] = hand.multiplicationAttack ?? [];
        usedTargets.add(hand.target);
        return {
          target: hand.target,
          piles: [...order.map(source => stacks[source]), []],
          regularAttack: [order.indexOf(regularSource), regularTile],
          multiplicationAttack: hand.multiplicationAttack && [order.indexOf(multiplicationSource), multiplicationTile]
        };
      });
      return {minimum, multiplications, hands};
    });
  }

  function openQuestion(match, player) {
    const {minimum, multiplications, hands} = match.questions[player.round];
    const {target, piles: start, regularAttack, multiplicationAttack} = hands[player.side];
    const attackStyle = player.incomingStyles.shift() ?? null;
    const attacked = attackStyle !== null;
    const piles = copyPiles(start);
    let attackTower = null;
    if (attacked) {
      const useMultiplication = multiplicationAttack && player.multiplicationUsed < multiplicationLimit;
      const [tower, tile] = useMultiplication ? multiplicationAttack : regularAttack;
      if (useMultiplication) player.multiplicationUsed++;
      piles[tower].splice(1, 0, tile);
      attackTower = tower;
    }
    Object.assign(player, {
      level: {target, multiplications, rule: "flip", minimum: minimum + Number(attacked)},
      piles, attacked, attackTower, attackStyle, moves: 0, pick: null, history: []
    });
  }

  function createMatch(random = Math.random) {
    const players = ["橘咪咪", "白奶油"].map((name, side) => ({
      name, side, round: 0, score: 0, charge: 0, incomingStyles: [], multiplicationUsed: 0, feedback: null,
      get pending() { return this.incomingStyles.length; }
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
    let attackStyle = null;
    if (player.charge >= 100) {
      player.charge -= 100;
      attack = opponent.pending === queueLimit ? "full" : "sent";
      if (attack === "sent") {
        const {styles} = EquationTowerRockEffects;
        attackStyle = styles[Math.floor(match.random() * styles.length)];
        opponent.incomingStyles.push(attackStyle);
      }
    }
    player.feedback = {
      title: optimal ? finishNames[Math.floor(match.random() * finishNames.length)] : "一般過關",
      points, progress, attack, attackStyle
    };
    if (player.score >= winningScore) {
      match.winner = index;
    } else {
      player.round++;
      openQuestion(match, player);
    }
  }

  function place(match, index, to, pick = match.players[index].pick) {
    const player = match.players[index];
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
      case "drag":
        return place(match, index, value.to, value.pick);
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
      ? `${value === null ? "頂牌須是數字，下面接運算牌" : `目前算出 ${value}`}${multiplicationStatus}`
      : "出貨塔目前是空的";
    return `<div class="battle-target" aria-label="本題任務">
        <p class="battle-round">第 ${player.round + 1} 題</p><p class="battle-target-value">目標 <strong>${level.target}</strong></p>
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
    const portraits = ["life-mimi-avatar.webp", "life-cream-avatar.webp"];
    const movementTip = typeof window.PointerEvent === "function"
      ? "點牌再點目的塔，也可拖曳積木。"
      : "點牌選取，再點目的塔。";
    root.innerHTML = `<header class="battle-header">
      <div><h1>方程式塔 <span>雙人競賽</span></h1><p>${movementTip}先達 ${winningScore} 分獲勝。</p></div>
      <div class="battle-actions">
        <button type="button" class="basic" id="battle-music-toggle" aria-label="背景音樂與音效" aria-pressed="false">聲音：關</button>
        <button type="button" class="basic" id="battle-rules-open" aria-haspopup="dialog">遊戲規則</button>
        ${control("重新比賽", "restart", "", 'class="basic"')}
      </div>
    </header>
    <p class="battle-result" role="status" tabindex="-1" hidden></p>
    <div class="battle-players">${match.players.map((player, index) => `<article class="battle-player" data-player="${index}">
      <div class="battle-console">
        <h3><img src="../assets/cat-gallery/${portraits[index]}" alt="" width="48" height="48" draggable="false"> ${player.name}</h3>
        <div class="battle-hud"></div>
      </div>
      <p class="battle-feedback" aria-live="polite"></p>
      <div class="battle-board" tabindex="-1" aria-label="${player.name}的盤面"></div>
    </article>`).join("")}</div>
    <div class="battle-effects" aria-hidden="true"><canvas class="battle-rock-canvas"></canvas></div>
    <div class="battle-drag-layer" aria-hidden="true"></div>
    <audio src="equation-tower-battle-music.wav" loop preload="none"></audio>`;

    const panels = Array.from(root.querySelectorAll("[data-player]"), panel => ({
      hud: panel.querySelector(".battle-hud"),
      feedback: panel.querySelector(".battle-feedback"),
      board: panel.querySelector(".battle-board")
    }));
    const result = root.querySelector(".battle-result");
    const effects = root.querySelector(".battle-effects");
    const canvas = effects.querySelector("canvas");
    const rocks = EquationTowerRockEffects.mount(canvas);
    const dragLayer = root.querySelector(".battle-drag-layer");
    const activeDrags = new Map();
    const music = root.querySelector("audio");
    const musicToggle = root.querySelector("#battle-music-toggle");
    let soundEngine;
    const setText = (node, message) => {
      if (node.textContent !== message) node.textContent = message;
    };
    const updateMusicToggle = () => {
      musicToggle.setAttribute("aria-pressed", String(!music.paused));
      setText(musicToggle, music.paused ? "聲音：關" : "聲音：開");
    };
    music.addEventListener("play", updateMusicToggle);
    music.addEventListener("pause", updateMusicToggle);
    music.addEventListener("error", () => music.pause());
    musicToggle.addEventListener("click", () => {
      if (music.paused) {
        const AudioEngine = window.AudioContext || window.webkitAudioContext;
        if (AudioEngine) {
          try {
            soundEngine ??= new AudioEngine();
            soundEngine.resume().catch(() => {});
          } catch {
            soundEngine = undefined;
          }
        }
        music.play().catch(updateMusicToggle);
      } else {
        music.pause();
        soundEngine?.suspend().catch(() => {});
      }
    });

    function playCue(name, delay = 0) {
      if (music.paused || soundEngine?.state !== "running") return;
      const start = soundEngine.currentTime + delay;
      for (const [from, to, volume, duration, offset = 0] of cueSounds[name]) {
        const tone = soundEngine.createOscillator();
        const envelope = soundEngine.createGain();
        const at = start + offset;
        tone.type = "triangle";
        tone.frequency.setValueAtTime(from, at);
        tone.frequency.exponentialRampToValueAtTime(to, at + duration);
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(volume, at + .012);
        envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
        tone.connect(envelope).connect(soundEngine.destination);
        tone.start(at);
        tone.stop(at + duration);
      }
    }

    function addCue(anchor, className, duration, text = "") {
      const cue = document.createElement("span");
      cue.className = className;
      cue.setAttribute("aria-hidden", "true");
      cue.textContent = text;
      anchor.append(cue);
      // Remove the cue even when the browser suppresses CSS animations.
      setTimeout(() => cue.remove(), duration);
      return cue;
    }

    function showAttack(index, style) {
      const source = panels[index].hud.querySelector(".battle-charge");
      const queue = panels[1 - index].hud.querySelector(".battle-queue");
      const timing = rocks.play({phase: "send", style, side: index, anchor: queue.querySelector(".battle-pending"), source});
      if (!timing) addCue(effects, "battle-attack", 620).dataset.sender = index;
      addCue(source, "battle-charge-cue", 620);
      const cue = addCue(queue, "battle-incoming-cue", timing ? timing.duration : 930, "待落 ＋1");
      if (timing) cue.style.animationDelay = `${timing.strike - 125}ms`;
      playCue("send", .09);
    }

    function renderHud(index) {
      const {hud, feedback} = panels[index];
      const {score, charge, attacked, pending, multiplicationUsed, name, feedback: notice} = match.players[index];
      hud.innerHTML = `<p class="battle-points"><strong>${score}</strong>／${winningScore} 分</p>
      <div class="battle-charge">
        <span>攻擊進度 <strong>${charge}%</strong></span>
        <progress max="100" value="${charge}" aria-label="${name}的攻擊進度"></progress>
      </div>
      <p class="battle-queue" aria-live="polite">本題 ${attacked ? "＋1" : "0"}・<span class="battle-pending">待落 ${pending}／${queueLimit}</span>・乘法加塊 ${multiplicationUsed}／${multiplicationLimit}</p>`;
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

    function handleAction(index, battleAction, value, keyboard = false) {
      if (battleAction === "restart") {
        cancelTaps();
        rocks.clear();
        effects.replaceChildren(canvas);
        match = createMatch();
        result.hidden = true;
        setText(result, "");
        renderAll();
        if (keyboard) panels[0].board.focus({preventScroll: true});
        return;
      }
      const player = match.players[index];
      const previousRound = player.round;
      const previousFeedback = player.feedback;
      if (!act(match, index, battleAction, value)) return;
      const cleared = player.feedback !== previousFeedback;
      const attackSent = cleared && player.feedback.attack === "sent";
      if (match.winner !== null) {
        cancelTaps();
        setText(result, `${player.name}獲勝！${match.players.map(side => `${side.name} ${side.score} 分`).join("・")}`);
        result.hidden = false;
        renderAll();
        if (keyboard) result.focus({preventScroll: true});
      } else {
        if (cleared) renderHud(index);
        // Update the other player's queue without replacing their playfield.
        if (attackSent) renderHud(1 - index);
        const maintainFocus = player.round === previousRound && player.pick;
        const focus = keyboard
          ? maintainFocus && (battleAction === "pick" || battleAction === "flip")
            ? `[data-battle-action="${battleAction}"][data-value="${value}"]`
            : ".battle-board"
          : null;
        renderBoard(index, focus);
      }
      if (!cleared) return;

      const {hud, board} = panels[index];
      const {points} = player.feedback;
      const strength = points === 2 ? " battle-cue-optimal" : "";
      addCue(board.querySelector(".battle-goal"), `battle-goal-cue${strength}`, 550);
      addCue(hud.querySelector(".battle-points"), `battle-point-cue${strength}`, 750, `＋${points} 分`);
      playCue(points === 2 ? "optimal" : "clear");
      if (attackSent) showAttack(index, player.feedback.attackStyle);
      if (player.round !== previousRound && player.attackTower !== null) {
        const block = board.querySelector(`[data-battle-action="pick"][data-value="${player.attackTower}-1"]`);
        const timing = rocks.play({phase: "land", style: player.attackStyle, side: index, anchor: block});
        addCue(block, timing ? "battle-landing-cue battle-rock-landing-cue" : "battle-landing-cue", timing?.duration ?? 780);
        playCue("land", timing ? timing.strike / 1000 : .18);
      }
    }

    function startDrag(button, press) {
      if (button.dataset.battleAction !== "pick" || !root.contains(button) || match.winner !== null) return null;
      const panel = button.closest("[data-player]");
      const index = Number(panel.dataset.player);
      if (activeDrags.has(index)) return null;
      const player = match.players[index];
      const [from, row] = button.dataset.value.split("-").map(Number);
      const selected = player.pick?.from === from && row < player.pick.take;
      const pick = selected ? {...player.pick} : {from, take: row + 1, flip: false};
      const cards = Array.from(button.closest(".battle-tower").querySelectorAll(".tile"))
        .filter(card => Number(card.dataset.value.split("-")[1]) < pick.take);
      const bounds = cards[0].getBoundingClientRect();
      const ghost = document.createElement("div");
      ghost.className = "battle-drag-ghost";
      ghost.style.width = `${bounds.width}px`;
      for (const card of cards) {
        const copy = document.createElement("span");
        copy.className = card.classList.contains("tile-long") ? "tile tile-long" : "tile";
        copy.dataset.kind = card.dataset.kind;
        copy.textContent = card.textContent;
        ghost.append(copy);
        card.classList.add("battle-lifted");
      }
      dragLayer.append(ghost);
      const drag = {
        index, panel, pick, cards, ghost, piles: player.piles, target: null,
        offsetX: press.x - bounds.left, offsetY: press.y - bounds.top
      };
      activeDrags.set(index, drag);
      return drag;
    }

    function findDrop(drag, event) {
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".battle-tower");
      if (target?.closest("[data-player]") !== drag.panel) return null;
      return Number(target.dataset.value) !== drag.pick.from || drag.pick.flip ? target : null;
    }

    function moveDrag(drag, event) {
      drag.ghost.style.transform = `translate3d(${event.clientX - drag.offsetX}px, ${event.clientY - drag.offsetY}px, 0)`;
      const target = findDrop(drag, event);
      if (target === drag.target) return;
      drag.target?.classList.remove("battle-drop-target");
      target?.classList.add("battle-drop-target");
      drag.target = target;
    }

    function endDrag(drag, event) {
      const target = event && findDrop(drag, event);
      activeDrags.delete(drag.index);
      drag.target?.classList.remove("battle-drop-target");
      drag.cards.forEach(card => card.classList.remove("battle-lifted"));
      drag.ghost.remove();
      if (target && match.players[drag.index].piles === drag.piles) {
        handleAction(drag.index, "drag", {to: Number(target.dataset.value), pick: drag.pick});
      }
    }

    const cancelTaps = bindTowerTaps(root, "[data-battle-action]", (button, keyboard) => {
      const {battleAction, value} = button.dataset;
      const index = Number(button.closest("[data-player]")?.dataset.player);
      if (!activeDrags.has(index)) handleAction(index, battleAction, value, keyboard);
    }, {start: startDrag, move: moveDrag, end: endDrag});
    renderAll();
  }

  return {createMatch, act, mount};

})();

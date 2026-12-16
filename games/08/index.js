import { evaluateCircuit } from './circuit.js';
import { distanceToWire, routeSquare, routeCurve, boundHandle } from './wire-route.js?v=20261216-circuit-questions';
import { mountWorkbook } from './workbook.js?v=20261216-circuit-questions';

const LABELS = {
  battery: '電池',
  bulb: '燈泡',
  pos: '正極',
  neg: '負極',
  tip: '底部接點',
  thread: '螺紋接點'
};
// The wire ends and the centres of the tappable marks share the metal contacts.
const POINTS = {
  battery: { pos: [-76, 0, -1, 0], neg: [70, 0, 1, 0] },
  bulb: { tip: [0, 50, 0, 1], thread: [-18, 16, -1, 0] }
};
const contacts = c => c.socket ? {thread:[-49,35,-1,0],tip:[49,35,1,0]} : POINTS[c.type];
const ARROW_STEPS = {
  ArrowLeft: [-8, 0], ArrowRight: [8, 0],
  ArrowUp: [0, -8], ArrowDown: [0, 8]
};
const samePoint = (a, b) => a?.compId === b?.compId && a?.pointType === b?.pointType;
const boardState = () => ({
  components: ['battery', 'bulb'].map((type) => ({ id: type + '-1', type, number: 1, slot: type === 'battery' ? 0 : 1, rotation: 0 })),
  wires: [],
  wireStyle: 'curve',
  nextId: 2,
  powered: false,
  sawLight: false
});

export async function mount(root, context = {}) {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./style.css?v=20261216-circuit-questions', import.meta.url).href;
  const stylesheetReady = new Promise((resolve, reject) => {
    stylesheet.addEventListener('load', resolve, { once: true });
    stylesheet.addEventListener('error', () => reject(new Error('電路介面樣式載入失敗')), { once: true });
  });

  root.innerHTML = `
    <div class="circuit-game">
      <header class="circuit-header">
        <h1>奇妙的電路實驗</h1>
        <a class="circuit-home">回農場</a>
      </header>
      <div class="circuit-modes" role="group" aria-label="實驗模式">
        <button type="button" data-mode="guided" aria-pressed="true">跟著做</button>
        <button type="button" data-mode="free" aria-pressed="false">自由出題</button>
        <button type="button" data-mode="workbook" aria-pressed="false">習作示範</button>
      </div>
      <div class="circuit-experiment">
        <div class="circuit-guide">
          <p class="circuit-instruction"></p>
          <button type="button" class="circuit-next" hidden>進入自由出題</button>
        </div>
        <div class="circuit-toolbar" role="group" aria-label="電路工具">
          <button type="button" data-tool="battery" aria-label="新增電池" hidden>＋ <svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true"><rect x="1" y="9" width="6" height="6" fill="#687579"/><rect x="5" y="3" width="34" height="18" rx="3" fill="#244e66"/><path fill="#eeac4c" d="M5 3h13v18H5z"/><path stroke="#fff" stroke-width="2" d="M7 12h9m-4-4v8m15-4h8"/></svg></button>
          <button type="button" data-tool="bulb" aria-label="新增燈泡" hidden>＋ <svg width="30" height="28" viewBox="0 0 30 30" aria-hidden="true"><path fill="#ffe5a3" stroke="#886033" stroke-width="2" d="M10 21C10 18 5 17 5 11a10 10 0 1 1 20 0c0 6-5 7-5 10Z"/><path stroke="#465664" stroke-width="3" d="M9 23h12m-10 4h8"/></svg></button>
          <button type="button" data-tool="aux" aria-pressed="true">接點標記</button>
          <button type="button" data-tool="reset">重置</button>
          <div class="circuit-wire-styles" role="group" aria-label="電線形狀" hidden>
            <span class="circuit-wire-scope">全部電線</span>
            <button type="button" data-wire-style="straight">直線</button>
            <button type="button" data-wire-style="square" aria-pressed="true">直角折線</button>
            <button type="button" data-wire-style="curve" aria-pressed="false">曲線</button>
          </div>
          <button type="button" data-tool="power" aria-pressed="false">開啟電源</button>
        </div>
        <div class="circuit-board" role="group" aria-label="接線區">
          <canvas aria-hidden="true"></canvas>
          <div class="circuit-bends">
            <button type="button" class="circuit-wire-handle" hidden></button>
          </div>
          <div class="circuit-parts"></div>
        </div>
        <p class="circuit-status" role="status"></p>
        <div class="circuit-wires" aria-label="已接的電線"></div>
      </div>
      <section class="circuit-workbook" aria-label="習作示範" hidden></section>
    </div>`;
  root.prepend(stylesheet);
  await stylesheetReady;

  const find = (selector) => root.querySelector(selector);
  const game = find('.circuit-game');
  const board = find('.circuit-board');
  const parts = find('.circuit-parts');
  const handle = find('.circuit-wire-handle');
  const canvas = find('canvas');
  const fore=document.createElement('canvas');
  fore.className='fore';
  board.append(fore);
  const front=fore.getContext('2d');
  const ctx = canvas.getContext('2d');
  const powerButton = find('[data-tool="power"]');
  const status = find('.circuit-status');
  const instruction = find('.circuit-instruction');
  const wireStyles = find('.circuit-wire-styles');
  const wireScope = find('.circuit-wire-scope');
  const experiment = find('.circuit-experiment');
  const workbook = find('.circuit-workbook');
  const hideWorkbookResult = mountWorkbook(workbook);
  find('.circuit-home').href = context.homeUrl || new URL('../../index.html', import.meta.url).href;

  const boards = { guided: boardState(), free: boardState() };
  const requestedMode = new URLSearchParams(window.location.search).get('mode');
  let mode = ['guided', 'workbook'].includes(requestedMode) ? requestedMode : 'free';
  let state = boards[mode] ?? boards.free;
  let selected = null;
  let drag = null;
  let preview = null;
  let showAux = true;
  let power = new Map();
  let elementById = new Map();
  let activeWire = null;
  let partScale = 1;
  const routes = new Map();

  const componentFor = (id) => state.components.find((component) => component.id === id);
  const wireFor = (id) => state.wires.find((wire) => wire.id === id);
  const endpointName = ({ compId, pointType }) => {
    const { type, number } = componentFor(compId);
    const count = state.components.filter((item) => item.type === type).length;
    return LABELS[type] + (mode === 'free' || count > 1 ? number : '') + LABELS[pointType];
  };

  const clamp = (value, size, part) => {
    const graphicReach = part.type === 'battery' ? 78 : 58;
    const margin = Math.min(Math.ceil(graphicReach * partScale) + 22, size / 2);
    return Math.max(margin, Math.min(value, size - margin));
  };
  function resizeBoard() {
    const width = board.clientWidth;
    if (!width) return;
    partScale = Number(getComputedStyle(game).getPropertyValue('--part-scale')) || 1;
    const columnWidth = Math.round(58 + 138 * partScale);
    const rowHeight = Math.round(52 + 98 * partScale);
    const perRow = Math.max(1, Math.floor(width / columnWidth));
    const slotCount = Math.max(0, ...state.components.map(({ slot }) => slot + 1));
    board.style.setProperty('--slot-height', (Math.ceil(slotCount / perRow) * rowHeight + 56) + 'px');
    const height = board.clientHeight;
    const rearrange = state.columns !== undefined && (state.columns !== perRow || state.layoutScale !== partScale);
    state.columns = perRow;
    state.layoutScale = partScale;
    for (const component of state.components) {
      const column = component.slot % perRow;
      const pair = mode==='free' && component.slot<2;
      if(mode==='free' && !pair && (rearrange || component.x===undefined)){
        let best=-1;
        for(let y=80*partScale+10;y<=height-70*partScale;y+=30*partScale)
          for(let x=88*partScale+8;x<=width-80*partScale;x+=30*partScale){
            const score=Math.min(...state.components.filter(c=>c!==component && c.x!==undefined).map(c=>Math.hypot(c.x-x,c.y-y)));
            if(score>best){component.x=x;component.y=y;best=score}
          }
        component.x=clamp(component.x,width,component);component.y=clamp(component.y,height,component);continue;
      }
      const row = Math.floor(component.slot / perRow);
      const initialX = pair ? width/2 : mode === 'guided' && perRow > 1
        ? width * (component.type === 'battery' ? 0.27 : 0.73)
        : width * (column + 0.5) / perRow;
      const initialY = pair ? (component.slot===0?height-95*partScale:100*partScale) : Math.round(125 * partScale) + row * rowHeight;
      component.x = clamp(rearrange ? initialX : (component.x ?? initialX), width, component);
      component.y = clamp(rearrange ? initialY : (component.y ?? initialY), height, component);
    }

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    if(fore.width!==canvas.width || fore.height!==canvas.height){fore.width=canvas.width;fore.height=canvas.height}
    front.setTransform(ratio,0,0,ratio,0,0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }

  function pointFor(endpoint) {
    const component = componentFor(endpoint.compId);
    const [x, y, dx, dy] = contacts(component)[endpoint.pointType];
    const angle = component.rotation * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: component.x + (x * cos - y * sin) * partScale,
      y: component.y + (x * sin + y * cos) * partScale,
      dx: dx * cos - dy * sin,
      dy: dx * sin + dy * cos
    };
  }

  function partBox(component) {
    const [left, right, top, bottom] = component.type === 'battery' ? [-76, 73, -30, 30] : component.socket ? [-57,57,-53,51] : [-34, 34, -53, 51];
    const angle = component.rotation * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const corners = [[left, top], [left, bottom], [right, top], [right, bottom]].map(([x, y]) => ({
      x: component.x + (x * cos - y * sin) * partScale,
      y: component.y + (x * sin + y * cos) * partScale
    }));
    return {
      left: Math.min(...corners.map(({ x }) => x)) - 2,
      right: Math.max(...corners.map(({ x }) => x)) + 2,
      top: Math.min(...corners.map(({ y }) => y)) - 2,
      bottom: Math.max(...corners.map(({ y }) => y)) + 2
    };
  }

  function drawWire(points, temporary = false, highlighted = false, ctx = canvas.getContext("2d")) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const { x, y } of points.slice(1)) ctx.lineTo(x, y);
    ctx.strokeStyle = temporary ? '#a94812' : '#fff8e8';
    ctx.lineWidth = temporary ? 4 : 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(temporary ? [6, 6] : []);
    ctx.stroke();
    if (!temporary) {
      ctx.strokeStyle = highlighted ? '#a94812' : '#38434a';
      ctx.lineWidth = highlighted ? 5 : 4;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function paint() {
    if (!board.clientWidth) return;
    front.clearRect(0,0,board.clientWidth,board.clientHeight);
    ctx.clearRect(0, 0, board.clientWidth, board.clientHeight);
    const size = { width: board.clientWidth, height: board.clientHeight };
    const boxes = new Map(state.components.map((component) => [component.id, partBox(component)]));
    const obstacles = [...boxes.values()];
    const contact = (endpoint) => ({ ...pointFor(endpoint), box: boxes.get(endpoint.compId) });
    routes.clear();
    for (const wire of state.wires) {
      const a = contact(wire.start);
      const b = contact(wire.end);
      const route = wire.style === 'straight'
        ? { points: [a, b] }
        : (wire.style === 'curve' ? routeCurve : routeSquare)(a, b, size, obstacles, wire.waypoint);
      routes.set(wire.id, route);
      drawWire(route.points, false, showAux && wire.id === activeWire, wire.style==='straight'?front:ctx);
    }
    const activeRoute = showAux && routes.get(activeWire)?.handle ? routes.get(activeWire) : null;
    handle.hidden = !activeRoute;
    if (activeRoute) {
      handle.style.left = activeRoute.handle.x + 'px';
      handle.style.top = activeRoute.handle.y + 'px';
      handle.textContent = '✥';
      handle.title = '上下左右拖曳電線';
      handle.setAttribute('aria-label', '上下左右移動電線');
    }
    for (const button of root.querySelectorAll('[data-select-wire]')) {
      button.setAttribute('aria-pressed', String(button.dataset.selectWire === activeWire && showAux));
    }
    if (preview && selected) {
      const routePreview = state.wireStyle === 'straight' ? ((a,b)=>({points:[a,b]})) : state.wireStyle === 'curve' ? routeCurve : routeSquare;
      drawWire(routePreview(contact(selected), preview, size, obstacles).points, true);
    }
    for (const component of state.components) {
      const entry = elementById.get(component.id);
      entry.style.left = component.x + 'px';
      entry.style.top = component.y + 'px';
      entry.style.setProperty('--part-angle', component.rotation + 'deg');
      const relativePower = state.powered ? power.get(component.id) || 0 : 0;
      entry.classList.toggle('is-lit', relativePower > 0);
      const voltage = Math.sqrt(relativePower);
      // Give dim lamps more visual contrast while preserving the single-lamp reference.
      const glow = relativePower < 1 ? 0.12 + 0.51 * relativePower : 0.25 + 0.38 * voltage;
      const halo = relativePower < 1 ? 6 + 19 * relativePower : 10 + 15 * voltage;
      entry.style.setProperty('--glow', relativePower ? Math.min(1, glow) : 0);
      entry.style.setProperty('--halo', relativePower ? Math.min(64, halo) + 'px' : '0px');
      for (const terminal of entry.querySelectorAll('[data-point-type]')) {
        terminal.setAttribute('aria-pressed', String(samePoint(selected, terminal.dataset)));
      }
    }
  }

  function renderParts() {
    elementById = new Map();
    parts.replaceChildren();
    for (const component of state.components) {
      const element = document.createElement('div');
      element.className = 'circuit-component circuit-component--' + component.type;
      const title = LABELS[component.type] + (mode === 'free' ? component.number : '');
      element.innerHTML = component.type === 'battery'
        ? '<div class="circuit-part-shape circuit-battery"><div class="circuit-battery-face"><span>＋</span><span class="circuit-battery-bars"></span><span>−</span></div><span class="circuit-battery-negative"></span></div>'
        : '<div class="circuit-part-shape circuit-lamp"><div class="circuit-glass"><svg class="filament" viewBox="0 0 60 61" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M23 56V44L14 30M37 56V44L46 30" stroke="#39454c" stroke-width="2.6"/><path d="M14 30L18 22L24 34L30 22L36 34L42 22L46 30" stroke="#25292c" stroke-width="3.8"/><path class="hot" d="M14 30L18 22L24 34L30 22L36 34L42 22L46 30" stroke="#fff9c4" stroke-width="1.8"/></svg></div><div class="circuit-thread"></div><div class="circuit-tip"></div></div>';
      const shape = element.firstElementChild;
      if (component.type==='bulb' && mode==='free') {
        if(component.socket) {
          shape.classList.add('mounted');
          shape.insertAdjacentHTML('beforeend','<div class="socket"><i></i><i></i></div>');
        }
        const toggle=document.createElement('button');
        toggle.className='swap';
        toggle.dataset.swap=component.id;
        toggle.textContent=component.socket?'拆座':'裝座';
        toggle.setAttribute('aria-label',title+toggle.textContent);
        element.append(toggle);
      }
      shape.dataset.movePart = component.id;
      shape.setAttribute('aria-hidden', 'true');
      if (mode === 'free') {
        const rotate = document.createElement('button');
        rotate.type = 'button';
        rotate.className = 'circuit-rotate';
        rotate.dataset.rotatePart = component.id;
        rotate.textContent = '↻';
        rotate.setAttribute('aria-label', '旋轉' + title);
        element.appendChild(rotate);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'circuit-remove-part';
        remove.dataset.removePart = component.id;
        remove.textContent = '×';
        remove.setAttribute('aria-label', '移除' + title);
        element.appendChild(remove);
      }
      for (const [pointType, [x, y]] of Object.entries(contacts(component))) {
        const terminal = document.createElement('button');
        terminal.type = 'button';
        terminal.className = 'circuit-terminal circuit-terminal--' + pointType;
        terminal.dataset.compId = component.id;
        terminal.dataset.pointType = pointType;
        terminal.style.setProperty('--point-x', x + 'px');
        terminal.style.setProperty('--point-y', y + 'px');
        terminal.setAttribute('aria-label', title + LABELS[pointType]);
        if(mode==='guided') terminal.title = title + LABELS[pointType];
        terminal.textContent = mode==='free' && component.type==='bulb' ? '•' : { pos: '＋', neg: '−', tip: '底', thread: '側' }[pointType];
        element.appendChild(terminal);
      }
      const caption = document.createElement('span');
      caption.className = 'circuit-part-label';
      caption.textContent = title;
      if(mode==='guided') element.appendChild(caption);
      elementById.set(component.id, element);
      parts.appendChild(element);
    }

    const wires = find('.circuit-wires');
    wires.replaceChildren();
    for (const wire of state.wires) {
      const name = endpointName(wire.start) + ' — ' + endpointName(wire.end);
      const item = document.createElement('div');
      item.className = 'circuit-wire-item';
      const choose = document.createElement('button');
      choose.type = 'button';
      choose.dataset.selectWire = wire.id;
      choose.textContent = mode==='free' ? '線 ' + (state.wires.indexOf(wire)+1) : name;
      choose.setAttribute('aria-label', '調整電線，' + name);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.removeWire = wire.id;
      remove.textContent = '×';
      remove.setAttribute('aria-label', '拿掉電線，' + name);
      item.append(choose, remove);
      wires.appendChild(item);
    }
    resizeBoard();
  }

  function updateStatus() {
    const { litBulbIds, bulbPower, directShort } = evaluateCircuit(state.components, state.wires);
    power = bulbPower;

    const glowing = state.powered ? litBulbIds.size : 0;
    if (glowing) state.sawLight = true;
    const isBreak = state.powered && state.sawLight && state.wires.length === 1 && !glowing;
    const guided = mode === 'guided';
    if (guided) {
      instruction.textContent = isBreak
        ? '拿掉一條線後，燈泡熄滅了。電路中斷，沒有完整的通路。'
        : glowing
          ? '燈泡亮了。從接線區下方拿掉一條電線，看看燈泡會怎樣。'
          : !state.powered && state.sawLight && state.wires.length === 1
            ? '再開啟電源，觀察少了一條線的燈泡。'
            : litBulbIds.size
              ? '接線完成。按「開啟電源」，觀察燈泡。'
              : '點兩個接點或拖曳接線。用兩條電線，把電池的兩端分別接到燈泡的底部和側邊。';
      find('.circuit-next').hidden = !isBreak;
    } else {
      instruction.textContent = '點兩個接點連線。點線可單獨改線形，點空白處可改全部。按「裝座」或「拆座」切換。';
      find('.circuit-next').hidden = true;
    }

    if (selected) {
      status.textContent = '已選擇' + endpointName(selected) + '，請選另一個接點。';
    } else if (!state.powered) {
      status.textContent = state.wires.length ? '已接 ' + state.wires.length + ' 條電線。' : '尚未接線。';
    } else if (directShort) {
      status.textContent = '偵測到電池短路。請檢查電池兩端的接線和方向。'
        + (glowing ? '其餘電路有 ' + glowing + ' 顆燈泡發光。' : '');
    } else if (!state.components.some(({ type }) => type === 'battery')) {
      status.textContent = '請加入一顆電池。';
    } else if (glowing) {
      const lampSummary = mode === 'free' ? state.components
        .filter(({ id }) => litBulbIds.has(id))
        .map(({ id, number }) => '燈泡' + number + (bulbPower.get(id) < 0.9 ? '較暗' : bulbPower.get(id) > 1.1 ? '較亮' : '基準亮度'))
        .join('、') : '';
      status.textContent = glowing + ' 顆燈泡發光。' + (lampSummary ? lampSummary + '。' : '');
    } else {
      status.textContent = '燈泡沒有發光。請檢查電線是否接成完整通路。';
    }
    if(mode==='free'){
      status.textContent=selected?'請選另一個接點。':!state.powered?'已接 '+state.wires.length+' 條線。':directShort?'短路。':glowing?'發光數量 '+glowing+'。':'未發光。';
    }
    powerButton.textContent = state.powered ? '關閉電源' : '開啟電源';
    powerButton.setAttribute('aria-pressed', String(state.powered));
    paint();
    const active = wireFor(activeWire);
    if (!guided) {
      wireScope.textContent = active ? '選取的電線' : '全部電線';
      for (const button of wireStyles.querySelectorAll('[data-wire-style]')) {
        button.setAttribute('aria-pressed', String(button.dataset.wireStyle === (active?.style ?? state.wireStyle)));
      }
    }
    const route = routes.get(activeWire);
    if (showAux && route && !selected) {
      status.textContent += route.handle
        ? ' 可上下左右拖動電線。'
        : ' 直線由兩端接點決定。要調整走向，可切換成曲線或直角折線。';
    }
  }

  function render() {
    for (const button of root.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    workbook.hidden = mode !== 'workbook';
    experiment.hidden = !workbook.hidden;
    if (mode === 'workbook') return;
    wireStyles.hidden = mode !== 'free';
    board.classList.toggle('circuit-board--free', mode === 'free');
    for (const type of ['battery', 'bulb']) {
      const button = find('[data-tool="' + type + '"]');
      button.hidden = mode === 'guided';
      button.disabled = state.components.filter((component) => component.type === type).length >= 5;
    }
    board.classList.toggle('hide-aux', !showAux);
    game.classList.toggle('editing',mode==='free');
    find('[data-tool="aux"]').textContent=mode==='free'?(showAux?'題圖預覽':'返回編輯'):'接點標記';
    find('[data-tool="aux"]').setAttribute('aria-pressed', String(showAux));
    renderParts();
    updateStatus();
  }

  function switchMode(nextMode) {
    if (nextMode === mode) return;
    state.powered = false;
    mode = nextMode;
    if (mode === 'workbook') {
      hideWorkbookResult();
      render();
      return;
    }
    state = boards[mode];
    activeWire = null;
    selected = null;
    preview = null;
    showAux = true;
    render();
  }

  function editWiring() {
    if (!state.wires.some(({ id }) => id === activeWire)) activeWire = null;
    selected = null;
    preview = null;
    render();
  }

  function pick(endpoint) {
    if (!endpoint || !showAux) return;
    activeWire = null;
    if (!selected || samePoint(selected, endpoint)) {
      selected = selected ? null : endpoint;
      updateStatus();
      return;
    }
    if (state.wires.some(({ start, end }) =>
      (samePoint(start, selected) && samePoint(end, endpoint)) ||
      (samePoint(end, selected) && samePoint(start, endpoint))
    )) {
      selected = null;
      updateStatus();
      status.textContent = '這兩個接點已經有一條電線。';
      return;
    }
    state.wires.push({ id: 'w-' + state.nextId++, start: selected, end: endpoint, style: state.wireStyle });
    editWiring();
    elementById.get(endpoint.compId)?.querySelector('[data-point-type="' + endpoint.pointType + '"]')?.focus({ preventScroll: true });
  }

  function boardPoint(event) {
    const rect = board.getBoundingClientRect();
    return { x: event.clientX - rect.left - board.clientLeft, y: event.clientY - rect.top - board.clientTop };
  }

  const endpointOf = (element) => {
    const target = element?.closest('[data-point-type]');
    if (!target || !board.contains(target)) return null;
    return { compId: target.dataset.compId, pointType: target.dataset.pointType };
  };

  function selectWire(id) {
    if (!showAux) return;
    activeWire = id;
    selected = null;
    preview = null;
    updateStatus();
  }

  function wireNear(position, tolerance = 12) {
    let closest = null;
    let best = tolerance;
    for (const [id, { points }] of routes) {
      const distance = distanceToWire(position, points);
      if (distance < best || (distance === best && (!closest || id === activeWire))) {
        best = distance;
        closest = id;
      }
    }
    return closest;
  }

  function moveWire(wire, route, dx, dy) {
    wire.waypoint = boundHandle(
      { x: route.handle.x + dx, y: route.handle.y + dy },
      { width: board.clientWidth, height: board.clientHeight }
    );
  }

  board.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const position = boardPoint(event);
    const terminal = endpointOf(event.target);
    const move = event.target.closest('[data-move-part]');
    const rotate = event.target.closest('[data-rotate-part]');
    if((mode==='free' && !showAux) || event.target.closest('[data-swap],[data-remove-part]')) return;
    if (terminal) drag = { kind: 'terminal', terminal, position };
    else if (move || rotate) {
      const component = componentFor(move?.dataset.movePart || rotate.dataset.rotatePart);
      drag = { kind: rotate ? 'rotate' : 'move', component, position, x: component.x, y: component.y };
    } else {
      if (!showAux) return;
      const usingHandle = Boolean(event.target.closest('.circuit-wire-handle'));
      const id = usingHandle ? activeWire : wireNear(position, event.pointerType === 'touch' ? 20 : 12);
      if (!id) {
        if (activeWire) selectWire(null);
        return;
      }
      selectWire(id);
      const route = routes.get(id);
      if (!route?.handle || (!usingHandle && mode !== 'free')) return;
      drag = { kind: 'shift-wire', wire: wireFor(id), route, position };
    }
    drag.pointerId = event.pointerId;
    board.setPointerCapture(event.pointerId);
  });

  board.addEventListener('pointermove', (event) => {
    if (drag?.pointerId !== event.pointerId) {
      if (mode === 'free' && event.pointerType === 'mouse' && event.target === board) {
        const hoverWire = showAux && routes.get(wireNear(boardPoint(event)));
        board.classList.toggle('can-grab-wire', Boolean(hoverWire?.handle));
        board.classList.toggle('can-select-wire', Boolean(hoverWire && !hoverWire.handle));
      }
      return;
    }
    const { x, y } = boardPoint(event);
    const dx = x - drag.position.x;
    const dy = y - drag.position.y;
    drag.moved ||= Math.hypot(dx, dy) >= 6;
    if (!drag.moved) return;
    if (drag.kind === 'terminal') {
      selected = drag.terminal;
      preview = { x, y };
    } else if (drag.kind === 'move') {
      drag.component.x = clamp(drag.x + dx, board.clientWidth, drag.component);
      drag.component.y = clamp(drag.y + dy, board.clientHeight, drag.component);
    } else if (drag.kind === 'rotate') {
      drag.component.rotation = Math.atan2(y - drag.component.y, x - drag.component.x) * 180 / Math.PI + 90;
    } else {
      moveWire(drag.wire, drag.route, dx, dy);
    }
    paint();
  });

  board.addEventListener('pointerup', (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const current = drag;
    drag = null;
    preview = null;
    if (current.kind === 'terminal') {
      if (!current.moved) {
        pick(current.terminal);
      } else {
        const target = endpointOf(document.elementFromPoint(event.clientX, event.clientY));
        if (target && !samePoint(current.terminal, target)) pick(target);
        else updateStatus();
      }
    } else if (current.kind === 'rotate' && !current.moved) {
      current.component.rotation += 90;
      paint();
    }
  });

  const cancelDrag = () => {
    if (!drag) return;
    drag = null;
    preview = null;
    updateStatus();
  };
  board.addEventListener('pointercancel', cancelDrag);
  board.addEventListener('lostpointercapture', cancelDrag);

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || (mode === 'workbook' && !button.dataset.mode)) return;
    const { tool, mode: targetMode, selectWire: wireId, removeWire, removePart, rotatePart, wireStyle } = button.dataset;
    if (targetMode || button.matches('.circuit-next')) {
      switchMode(targetMode || 'free');
     } else if (button.dataset.swap) {
      const c=componentFor(button.dataset.swap);
      c.socket=!c.socket;
      editWiring();
    } else if (wireId) {
      selectWire(activeWire === wireId ? null : wireId);
      if (activeWire) handle.focus({ preventScroll: true });
    } else if (wireStyle && mode === 'free') {
      const active = wireFor(activeWire);
      if (active) {
        active.style = wireStyle;
      } else {
        state.wireStyle = wireStyle;
        for (const wire of state.wires) wire.style = wireStyle;
      }
      updateStatus();
    } else if (tool === 'reset') {
      state = boards[mode] = boardState();
      showAux = true;
      editWiring();
    } else if (tool === 'power') {
      state.powered = !state.powered;
      selected = null;
      preview = null;
      updateStatus();
    } else if (tool === 'aux') {
      showAux = !showAux;
      activeWire = null;
      selected = null;
      preview = null;
      board.classList.toggle('hide-aux', !showAux);
      if(mode==='free') button.textContent=showAux?'題圖預覽':'返回編輯';
      button.setAttribute('aria-pressed', String(showAux));
      updateStatus();
    } else if (tool === 'battery' || tool === 'bulb') {
      const number = state.nextId++;
      const used = state.components.filter((component) => component.type === tool).map((component) => component.number);
      const displayNumber = [1, 2, 3, 4, 5].find((candidate) => !used.includes(candidate));
      const occupied = new Set(state.components.map(({ slot }) => slot));
      let slot = 0;
      while (occupied.has(slot)) slot += 1;
      state.components.push({ id: tool + '-' + number, type: tool, number: displayNumber, slot, rotation: 0 });
      editWiring();
    } else if (removeWire || removePart) {
      state.wires = state.wires.filter(({ id, start, end }) =>
        id !== removeWire && start.compId !== removePart && end.compId !== removePart
      );
      if (removePart) state.components = state.components.filter(({ id }) => id !== removePart);
      editWiring();
    } else if (event.detail === 0) {
      if (rotatePart) {
        componentFor(rotatePart).rotation += 90;
        paint();
      } else {
        pick(endpointOf(button));
      }
    }
  });
  board.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      selectWire(null);
      return;
    }
    const route = routes.get(activeWire);
    if (event.target !== handle || !route?.handle) return;
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    moveWire(wireFor(activeWire), route, ...step);
    paint();
  });

  new ResizeObserver(resizeBoard).observe(board);
  render();
}

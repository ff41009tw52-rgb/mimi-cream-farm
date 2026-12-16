import { evaluateCircuit } from './circuit.js';

const components = [
  { id: 'battery-1', type: 'battery' },
  { id: 'bulb-1', type: 'bulb' }
];

const connections = [
  {
    red: ['neg', 'tip', 'M155 297 C81 289 48 235 91 199 C128 168 254 167 317 197'],
    black: ['pos', 'tip', 'M503 297 C581 289 612 235 571 199 C539 167 411 166 343 197'],
    reason: '兩條電線都接在燈泡底部的同一個接點，燈泡側邊沒接上，電流不會通過燈絲。'
  },
  {
    red: ['neg', 'tip', 'M155 297 C81 289 48 235 91 199 C128 168 254 167 317 197'],
    black: ['pos', 'thread', 'M503 297 C579 285 604 233 571 195 C531 151 432 142 355 150'],
    reason: '電池的正、負極分別接到燈泡側邊和底部，形成通過燈絲的完整通路。'
  },
  {
    red: ['pos', 'thread', 'M503 304 C588 283 591 207 527 163 C472 125 410 133 355 150'],
    black: ['pos', 'tip', 'M503 292 C569 274 564 226 513 199 C469 174 407 172 343 197'],
    reason: '燈泡底部和側邊雖然都接了電線，但兩條線都接到電池正極，負極沒接上，無法形成完整通路。'
  }
];

const batteryLabels = { pos: '正極', neg: '負極' };
const bulbLabels = { tip: '底部接點', thread: '側邊接點' };

export function mountWorkbook(section) {
  section.innerHTML = `
    <div class="workbook-controls">
      <div class="workbook-cases" role="group" aria-label="選擇習作接法">
        ${connections.map((_, index) => `<button type="button" data-workbook-case="${index}" aria-pressed="false">接法 ${index + 1}</button>`).join('')}
      </div>
      <button type="button" class="workbook-reveal">揭曉結果</button>
    </div>
    <svg class="workbook-diagram" viewBox="0 0 660 340" role="img" aria-label="">
      <defs>
        <linearGradient id="workbook-battery" x2="0" y2="1">
          <stop stop-color="#95d2f0"/>
          <stop offset=".29" stop-color="#287eb1"/>
          <stop offset="1" stop-color="#124b72"/>
        </linearGradient>
        <linearGradient id="workbook-metal" x2="0" y2="1">
          <stop stop-color="#eef3f5"/>
          <stop offset=".56" stop-color="#b3bdc5"/>
          <stop offset="1" stop-color="#77838e"/>
        </linearGradient>
        <radialGradient id="workbook-glow">
          <stop stop-color="#ffcf49" stop-opacity=".65"/>
          <stop offset="1" stop-color="#ffcf49" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle class="workbook-halo" cx="330" cy="82" r="100" fill="url(#workbook-glow)"/>
      <g fill="none" stroke-linecap="round" stroke-width="8">
        <path class="workbook-wire-black" stroke="#222d36"/>
        <path class="workbook-wire-red" stroke="#b83235"/>
      </g>
      <g aria-hidden="true">
        <rect x="480" y="282" width="33" height="30" rx="8" fill="url(#workbook-metal)" stroke="#56606a" stroke-width="2"/>
        <rect x="155" y="269" width="342" height="56" rx="10" fill="url(#workbook-battery)" stroke="#174666" stroke-width="2"/>
        <path d="M173 269h-8a10 10 0 0 0-10 10v36a10 10 0 0 0 10 10h8z" fill="url(#workbook-metal)" stroke="#56606a" stroke-width="2"/>
        <path d="M454 269h29q14 0 14 14v28q0 14-14 14h-29z" fill="#efbf5a" stroke="#987027" stroke-width="2"/>
        <path d="M183 278h255" stroke="#e1f5ff" stroke-width="5" stroke-linecap="round" opacity=".5"/>
        <circle cx="200" cy="297" r="16" fill="#f4f7f9"/>
        <circle cx="474" cy="297" r="16" fill="#fff8df"/>
        <path d="M193 297h14m260 0h14m-7-7v14" stroke="#1f323e" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      <g aria-hidden="true">
        <path class="workbook-glass" d="M309 136c-2-13-11-17-20-29a49 49 0 1 1 82 0c-9 12-18 16-20 29z" stroke-width="3"/>
        <path d="M318 133v-20l-12-19 6-12 9 18 9-18 9 18 9-18 6 12-12 19v20" fill="none" stroke="#303a40" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M300 83a30 30 0 0 1 15-25" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        <rect x="304" y="133" width="52" height="53" rx="8" fill="url(#workbook-metal)" stroke="#59656e" stroke-width="2"/>
        <path d="M306 146l48-5m-48 16 48-5m-48 16 48-5m-46 16 44-5" stroke="#5e6970" stroke-width="3" stroke-linecap="round"/>
        <path d="M310 185h40v6q0 5-7 5h-26q-7 0-7-5z" fill="#303b43"/>
        <rect x="313" y="194" width="34" height="8" rx="4" fill="#6c7881" stroke="#303b43" stroke-width="1.5"/>
      </g>
      <g stroke-width="2" stroke="#fffdf8">
        <circle class="workbook-contact-black" r="5.5" fill="#222d36"/>
        <circle class="workbook-contact-red" r="5.5" fill="#b83235"/>
      </g>
      <g class="workbook-question" aria-hidden="true">
        <circle cx="330" cy="79" r="23" fill="#fcf2ce"/>
        <text x="330" y="91" fill="#7f3822" text-anchor="middle" font-family="inherit" font-size="36" font-weight="800">?</text>
      </g>
    </svg>
    <p class="workbook-result" role="status"><strong></strong><span></span></p>`;

  const buttons = [...section.querySelectorAll('[data-workbook-case]')];
  const reveal = section.querySelector('.workbook-reveal');
  const diagram = section.querySelector('.workbook-diagram');
  const resultTitle = section.querySelector('.workbook-result strong');
  const resultReason = section.querySelector('.workbook-result span');
  let selectedCase = 0;
  let revealed = false;

  function render() {
    const { red, black, reason } = connections[selectedCase];
    const wires = [red, black].map(([battery, bulb]) => ({
      start: { compId: 'battery-1', pointType: battery },
      end: { compId: 'bulb-1', pointType: bulb }
    }));
    const lit = revealed && evaluateCircuit(components, wires).litBulbIds.has('bulb-1');
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selectedCase));
    });
    for (const [color, connection] of [['red', red], ['black', black]]) {
      const path = connection[2];
      diagram.querySelector('.workbook-wire-' + color).setAttribute('d', path);
      const [x, y] = path.split(' ').slice(-2);
      const dot = diagram.querySelector('.workbook-contact-' + color);
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
    }
    const describe = ([battery, bulb]) => '電池' + batteryLabels[battery] + '接到燈泡' + bulbLabels[bulb];
    diagram.setAttribute('aria-label', `接法 ${selectedCase + 1}。紅線：${describe(red)}。黑線：${describe(black)}。`);
    section.dataset.state = revealed ? (lit ? 'lit' : 'unlit') : 'predict';
    reveal.textContent = revealed ? '收起結果' : '揭曉結果';
    resultTitle.textContent = revealed ? (lit ? '燈泡會亮' : '燈泡不會亮') : '猜猜看，燈泡會亮嗎？';
    resultReason.textContent = revealed ? reason : '';
  }

  function hideResult() {
    revealed = false;
    render();
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (selectedCase === index) return;
      selectedCase = index;
      hideResult();
    });
  });
  reveal.addEventListener('click', () => {
    revealed = !revealed;
    render();
  });
  render();
  return hideResult;
}

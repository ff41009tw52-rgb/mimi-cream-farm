(() => {
  'use strict';
  const grades = { 3: '三年級', 4: '四年級', 5: '五年級', 6: '六年級' };
  // Games without a catalog cover can use their own opening illustration.
  const openingArt = {
    'chinese-sensory-kitchen': 'learning-games/story/art/recipe.webp',
    'chinese-character-factory': 'learning-games/story/art/characters.webp',
  };
  const element = (tag, className, value) => {
    const node = document.createElement(tag);
    node.className = className;
    if (value) node.textContent = value;
    return node;
  };
  const safeUrl = value => {
    if (!value?.trim()) return '';
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  };
  const ready = game => game.status === 'published' && !!safeUrl(game.url);
  const catalog = window.LEARNING_GAMES?.chinese;
  const buttons = [...document.querySelectorAll('[data-grade]')];
  const shelves = document.querySelector('#shelves');
  const status = document.querySelector('#status');
  const empty = document.querySelector('#empty');

  function book(game, featured) {
    const playable = ready(game);
    const card = element(playable ? 'a' : 'article', 'book');
    card.dataset.game = game.id;
    card.dataset.art = game.artwork || 'book';
    if (playable) card.href = safeUrl(game.url);
    const heading = element('div', 'cover-heading');
    const meta = element('div', 'imprint');
    meta.append(element('span', 'grade', game.grades.map(g => grades[g] || g + '年級').join('・')));
    if (featured) meta.append(element('span', 'pick', '推薦遊戲'));
    const title = element('h3', 'book-title', game.title);
    title.id = 'title-' + game.id;
    card.setAttribute('aria-labelledby', title.id);
    heading.append(meta, title);
    const art = element('div', 'illustration');
    art.setAttribute('aria-hidden', 'true');
    const monogram = () => art.replaceChildren(element('span', 'monogram', game.icon || '文'));
    const cover = safeUrl(game.cover || openingArt[game.id]);
    if (cover) {
      const img = element('img', '');
      img.alt = '';
      img.addEventListener('error', monogram, { once: true });
      img.src = cover;
      art.append(img);
    } else monogram();
    const page = element('div', 'page');
    page.append(element('p', 'topic', game.topic), element('p', 'description', game.description));
    if (playable) page.append(element('span', 'action', '開始玩'));
    card.append(heading, art, page);
    return card;
  }

  function collection(title, games, featured, available) {
    const section = element('section', available ? 'collection playable' : 'collection upcoming');
    const heading = element('h2', 'shelf-heading', title);
    const grid = element('div', 'book-grid');
    grid.append(...games.map(game => book(game, featured.includes(game))));
    section.append(heading, grid);
    return section;
  }
  function select(grade) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.grade === grade)));
    const label = grades[grade] || '全部年級';
    const selected = catalog.filter(game => game.status !== 'hidden' &&
      (grade === 'all' || game.grades.includes(grade))).sort((a,b) =>
      Number(ready(b)) - Number(ready(a)) ||
      (ready(a) && ready(b) ? (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) : 0) ||
      (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id));
    const featured = selected.filter(game => game.featured).slice(0, 2);
    const published = selected.filter(ready);
    const upcoming = selected.filter(game => !ready(game));
    const sections = [];
    if (published.length) sections.push(collection('可以玩', published, featured, true));
    if (upcoming.length) sections.push(collection('準備中', upcoming, featured, false));
    shelves.replaceChildren(...sections);
    empty.hidden = selected.length > 0;
    document.querySelector('#empty-title').textContent = (grades[grade] ? label + '的' : '') + '遊戲還在準備中';
    status.textContent = label + '，' + published.length + ' 款可以玩，' + upcoming.length + ' 款準備中。';
  }
  if (!Array.isArray(catalog)) {
    status.className = 'notice';
    status.textContent = '遊戲清單沒載入。請重新整理頁面再試一次。';
    return;
  }
  buttons.forEach(button => {
    button.setAttribute('aria-controls', 'shelves empty');
    button.addEventListener('click', () => select(button.dataset.grade));
  });
  document.querySelector('#show-all').addEventListener('click', () => {
    select('all');
    buttons[0].focus();
  });
  select('all');
})();

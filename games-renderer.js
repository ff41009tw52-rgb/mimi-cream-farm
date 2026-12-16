(() => {
  'use strict';

  const homepageFeatures = Object.freeze([
    Object.freeze({
      id: 'grade4-circuit-lab',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'science',
      icon: 'fas fa-battery-full',
      title: '電路實驗室',
      description: '自由接線，試著用一條電線點亮裸燈泡、讓風扇反轉，或測試哪些物品會導電。',
      url: 'grade4-lab/circuit-lab.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-15'
    }),
    Object.freeze({
      id: 'grade4-battery-circuits',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'science',
      icon: 'fas fa-battery-full',
      title: '電池的串聯和並聯',
      description: '比較單顆電池、電池串聯和電池並聯時的亮度與持續時間，也可以自由接線。',
      url: 'grade4-lab/2_1.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-02'
    }),
    Object.freeze({
      id: 'grade4-bulb-circuits',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'science',
      icon: 'fas fa-lightbulb',
      title: '燈泡的串聯和並聯',
      description: '用一顆電池比較兩種燈泡接法，觀察其中一個燈泡故障時的變化。',
      url: 'grade4-lab/2_2.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-02'
    }),
    Object.freeze({
      id: 'grade4-light-reflection',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'science',
      icon: 'fas fa-sun',
      title: '光的反射',
      description: '轉動鏡子或改變雷射筆的照射方向，觀察並記錄反射光的路線。',
      url: 'grade4-lab/2_3.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-02'
    }),
    Object.freeze({
      id: 'iron-rust-lab',
      grades: Object.freeze(['5']),
      gradeLabel: '五年級',
      subject: 'science',
      icon: 'fas fa-flask',
      title: '檢驗鐵生鏽是否會用掉氧氣',
      description: '比較滴醋鋼絲絨與空廣口瓶，觀察生鏽後的氧氣及燭火變化，再完成實驗紀錄與條件分類。',
      url: 'iron-rust-lab-large-text.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-11T16:31:00+08:00'
    }),
    Object.freeze({
      id: 'air-and-combustion',
      grades: Object.freeze(['5']),
      gradeLabel: '五年級',
      subject: 'science',
      icon: 'fas fa-fire',
      title: '空氣與燃燒',
      description: '搧風觀察炭火，再用三種大小的廣口瓶比較蠟燭熄滅的時間。',
      url: 'air-and-combustion.html',
      actionLabel: '開始實驗',
      actionIcon: 'fas fa-flask',
      publishedAt: '2026-12-01T16:00:00+08:00'
    }),
    Object.freeze({
      id: 'plant-helper',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-seedling',
      title: '植物小幫手',
      description: '和橘咪咪、白奶油一起問澆水、扦插和種植。',
      url: 'herb-cutting-journal/plant-helper.html',
      actionLabel: '問植物小幫手',
      actionIcon: 'fas fa-comment',
      publishedAt: '2026-12-01T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'herb-cutting-journal',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-seedling',
      title: '香草扦插觀察日記',
      description: '記錄艾草、薄荷和芳香萬壽菊的居家種植，並排比較不同日期的照片。',
      url: 'herb-cutting-journal/',
      actionLabel: '開啟觀察日記',
      actionIcon: 'fas fa-camera',
      publishedAt: '2026-11-30T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'qingxi-earth-atlas',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-mountain',
      title: '青溪調查隊｜大地探索圖',
      description: '跟著青溪調查隊走訪 8 個觀測區，在河灣放流浮標、觀察兩岸的變化，再把發現記進觀察紀錄。',
      url: 'qingxi-earth-atlas/',
      actionLabel: '開始大地探索',
      actionIcon: 'fas fa-compass',
      publishedAt: '2026-11-28T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'campus-herb-guide',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-seedling',
      title: '校園香草植物圖鑑',
      description: '用真實照片認識香草園與生態池旁的十二種植物，練習觀察葉形、花朵和枝條。',
      url: 'herb-guide/',
      actionLabel: '開啟植物圖鑑',
      actionIcon: 'fas fa-book-open',
      publishedAt: '2026-11-18T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'class-aquarium',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-fish',
      title: '班級彩繪水族館',
      description: '拍攝彩繪著色紙，把畫好的海洋生物放進水族館。',
      url: 'class-aquarium-v3-scan.html',
      actionLabel: '開啟拍照掃描',
      actionIcon: 'fas fa-camera',
      publishedAt: '2026-11-17T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'minan-bird-observation',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-dove',
      title: '🐦 民安羽跡｜校園鳥類觀察站',
      description: '橘咪咪和白奶油發現校園裡有好多鳥兒！快來看看有哪些鳥類造訪校園，透過照片、外形特徵和鳥叫聲認識這些羽毛朋友！',
      url: 'bird.html',
      actionLabel: '開始觀察',
      actionIcon: 'fas fa-binoculars',
      publishedAt: '2026-11-09T23:00:00+08:00'
    }),
    Object.freeze({
      id: 'oppenheimer-history',
      grades: Object.freeze([]),
      gradeLabel: '探索天地',
      category: 'explore',
      subject: 'science',
      icon: 'fas fa-atom',
      title: '奧本海默｜生平與成就',
      description: '走進奧本海默的生平與學術成就，閱讀歷史檔案，並與 AI 模擬的歷史人物展開對話。',
      url: 'Oppenheimer.html',
      actionLabel: '探索歷史人物',
      actionIcon: 'fas fa-book-open',
      publishedAt: '2026-08-28T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'science-review-4a',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'science',
      icon: 'fas fa-leaf',
      title: '四上第一次總複習',
      description: '栗喉蜂虎住哪裡？睡蓮和荷花又差在哪？橘咪咪準備了 60 道題目，白奶油卻把答案搞混了！快和組員一起討論、選好答案，等老師揭曉，看看哪一組能拿下最高探險積分！',
      url: 'science-review-4a/index.html',
      actionLabel: '開始複習',
      actionIcon: 'fas fa-play',
      publishedAt: '2026-11-01T16:30:00+08:00'
    }),
    Object.freeze({
      id: 'youyou-aquarium',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'life',
      icon: 'fas fa-fish',
      title: '🐠 悠悠水族箱',
      description: '替魚兒取個名字，選擇合適的飼料，陪牠們慢慢長大！收集金幣、認識十五種魚，搭配二十四種布置打造自己的水族箱，還能觀察魚的身體構造與呼吸。',
      url: 'aquarium-v0.6.html',
      actionLabel: '開始養魚',
      actionIcon: 'fas fa-fish',
      publishedAt: '2026-10-21T00:00:00+08:00'
    }),
    Object.freeze({
      id: 'fish-breathing-review',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'life',
      icon: 'fas fa-fish',
      title: '🐟 魚兒呼吸複習站・簡易版',
      description: '快速複習魚怎麼呼吸！調整播放速度，同步放大觀察嘴巴與鰓蓋，看看水流方向和魚鰓，隨時停在吸水或排水畫面。',
      url: 'fish-breathing-review.html',
      actionLabel: '開始輕鬆複習',
      actionIcon: 'fas fa-play',
      publishedAt: '2026-10-13T22:49:32+08:00'
    }),
    Object.freeze({
      id: 'fish-breathing-lab',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'life',
      icon: 'fas fa-fish',
      title: '🐟 魚兒呼吸實驗室',
      description: '魚在水裡怎麼呼吸？動手慢放與拖動動畫，同步放大觀察口與鰓蓋，標記關鍵瞬間，再追蹤水流和氧氣，完成自己的觀察卡！',
      url: 'fish-breathing.html',
      actionLabel: '開始觀察呼吸',
      actionIcon: 'fas fa-search-plus',
      publishedAt: '2026-10-13T13:16:12+08:00'
    }),
    Object.freeze({
      id: 'aquatic-observation',
      grades: Object.freeze(['4']),
      gradeLabel: '四年級',
      subject: 'life',
      icon: 'fas fa-water',
      title: '🌿 水生植物觀察任務',
      description: '跟著橘咪咪與白奶油到生態池實地觀察七種水生植物！拍下植物特徵、完成觀察題目，再整理植物分類與環境調查。',
      url: 'aquatic.html',
      actionLabel: '開始觀察',
      actionIcon: 'fas fa-camera',
      publishedAt: '2026-09-24T00:00:00+08:00'
    })
  ]);

  const getGames = () => {
    const games = [
      ...homepageFeatures,
      ...(Array.isArray(window.FARM_GAMES) ? window.FARM_GAMES : [])
    ];

    return games
      .map((game, originalIndex) => ({
        game,
        originalIndex,
        publishedTime: Date.parse(game.publishedAt || '') || 0
      }))
      .sort((left, right) =>
        right.publishedTime - left.publishedTime ||
        left.originalIndex - right.originalIndex
      )
      .map(({ game }) => game);
  };

  // Alternate homepages use the same sorted catalogue with their own card layout.
  if (document.currentScript?.hasAttribute('data-catalog-only')) {
    window.FARM_HOME_GAMES = Object.freeze(getGames());
    return;
  }

  const createIcon = (className) => {
    const icon = document.createElement('i');
    icon.className = className || 'fas fa-flask';
    icon.setAttribute('aria-hidden', 'true');
    return icon;
  };

  const updatedPreviews = new Set([
    "grade4-light-reflection", "air-and-combustion", "qingxi-earth-atlas", "science-review-4a", "fish-breathing-review",
    "fish-breathing-lab", "game-01", "game-02", "game-04", "game-07",
    "game-08", "game-15", "game-16", "game-20", "game-22",
    "game-27", "game-31", "game-33", "game-39", "game-41",
  ]);

  const previewIds = document.currentScript?.hasAttribute('data-game-previews')
    ? new Set([
        "grade4-circuit-lab", "grade4-battery-circuits",
        "grade4-bulb-circuits",
        "grade4-light-reflection",
        "air-and-combustion",
        "iron-rust-lab",
        "plant-helper",
        "herb-cutting-journal",
        "qingxi-earth-atlas",
        "campus-herb-guide",
        "class-aquarium",
        "minan-bird-observation",
        "science-review-4a",
        "youyou-aquarium",
        "fish-breathing-review",
        "fish-breathing-lab",
        "aquatic-observation",
        "game-39",
        "game-41",
        "oppenheimer-history",
        "game-40",
        "game-26",
        "game-27",
        "game-28",
        "game-30",
        "game-31",
        "game-32",
        "game-33",
        "game-35",
        "game-25",
        "game-22",
        "game-24",
        "game-20",
        "game-21",
        "game-04",
        "game-01",
        "game-02",
        "game-03",
        "game-05",
        "game-07",
        "game-08",
        "game-09",
        "game-11",
        "game-12",
        "game-12-2",
        "game-14",
        "game-19",
        "game-15",
        "game-18",
        "game-16",
        "game-17",
      ])
    : new Set();

  const addGamePreview = (header, gameId) => {
    if (!previewIds.has(gameId)) return;
    const preview = document.createElement('img');
    preview.className = 'game-preview';
    preview.loading = 'lazy';
    preview.decoding = 'async';
    preview.width = 640;
    preview.height = 320;
    preview.alt = '';
    preview.addEventListener('error', () => { preview.hidden = true; }, { once: true });
    const revision = updatedPreviews.has(gameId) ? 4
      : (gameId === "game-18" || gameId === "game-19") ? 3 : 2;
    preview.src = `assets/game-previews/${gameId}.webp?v=${revision}`;
    header.append(preview);
  };

  const createGameCard = (game) => {
    const card = document.createElement('div');
    card.className = 'science-card';
    card.setAttribute('role', 'listitem');
    card.dataset.grades = game.grades.join(',');
    if (game.subject) card.dataset.subject = game.subject;
    if (game.category) card.dataset.category = game.category;
    card.dataset.gameId = game.id;

    const header = document.createElement('div');
    header.className = 'card-icon-header';

    const badge = document.createElement('span');
    badge.className = 'grade-badge';
    badge.textContent = game.gradeLabel;
    header.append(badge, createIcon(game.icon));
    addGamePreview(header, game.id);

    const body = document.createElement('div');
    body.className = 'card-body';

    const title = document.createElement('h3');
    title.id = `${game.id}-title`;
    title.textContent = game.title;
    card.setAttribute('aria-labelledby', title.id);

    const description = document.createElement('p');
    description.className = 'desc';
    description.textContent = game.description;
    body.append(title, description);

    const link = document.createElement('a');
    link.href = game.url;
    link.className = 'open-btn';
    link.setAttribute(
      'aria-label',
      `${game.actionLabel}：${String(game.title).replace(/^[^A-Za-z0-9\u3400-\u9fff]+/, '')}`
    );
    link.append(document.createTextNode(`${game.actionLabel} `), createIcon(game.actionIcon));

    card.append(header, body, link);
    return card;
  };

  const renderGames = () => {
    const grid = document.getElementById('game-grid');
    if (!grid) return;

    const games = getGames();
    if (!games.length) {
      console.warn('[Science Farm] No game data found. Check that games-data.js loads before games-renderer.js.');
      const message = document.createElement('p');
      message.textContent = '遊戲清單暫時無法載入，請重新整理頁面。';
      grid.replaceChildren(message);
      return;
    }

    grid.setAttribute('role', 'list');
    const fragment = document.createDocumentFragment();
    games.forEach((game) => fragment.appendChild(createGameCard(game)));
    grid.replaceChildren(fragment);

    const status = document.getElementById('filter-status');
    if (status) status.textContent = `目前顯示全部 ${games.length} 個遊戲。`;
  };

  const updateFilterStatus = (selectedGrade, visibleCount) => {
    const status = document.getElementById('filter-status');
    if (!status) return;

    const gradeLabels = { '3': '三年級', '4': '四年級', '5': '五年級', '6': '六年級', explore: '探索天地' };
    const label = selectedGrade === 'all' ? '全部' : gradeLabels[selectedGrade] || `${selectedGrade}年級`;
    status.textContent = `目前顯示${label} ${visibleCount} 個遊戲。`;
  };

  const setupGradeFilters = () => {
    const filterButtons = document.querySelectorAll('.filter-btn');
    if (!filterButtons.length) return;

    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', button.classList.contains('active') ? 'true' : 'false');
      button.addEventListener('click', () => {
        filterButtons.forEach((item) => {
          item.classList.remove('active');
          item.setAttribute('aria-pressed', 'false');
        });
        button.classList.add('active');
        button.setAttribute('aria-pressed', 'true');

        const selectedGrade = button.dataset.filter;
        let visibleCount = 0;
        document.querySelectorAll('#game-grid .science-card').forEach((card) => {
          const grades = (card.dataset.grades || '').split(',').filter(Boolean);
          const shouldShow = selectedGrade === 'all' ||
            (selectedGrade === 'explore' ? card.dataset.category === 'explore' : grades.includes(selectedGrade));
          card.classList.toggle('hidden', !shouldShow);
          if (shouldShow) visibleCount += 1;
        });
        updateFilterStatus(selectedGrade, visibleCount);
      });
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderGames();
    setupGradeFilters();
  });
})();

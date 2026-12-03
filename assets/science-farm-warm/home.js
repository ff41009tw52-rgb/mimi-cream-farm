(() => {
  'use strict';

  const site = new URL('./', window.location.href);
  const games = window.FARM_HOME_GAMES || [];
  window.FARM_GAMES = games;
  const grid = document.getElementById('game-grid');
  const search = document.getElementById('farm-search-input');
  const clearSearch = document.getElementById('clear-search-btn');
  const emptyResults = document.getElementById('empty-search-state');
  const resultCount = document.getElementById('visible-count-badge');
  const filterButtons = [...document.querySelectorAll('.filter-btn')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selectedFilter = 'all';

  function icon(className) {
    const element = document.createElement('i');
    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    return element;
  }

  function normalized(text) {
    return text.normalize('NFKC').trim().toLowerCase();
  }


  // A painted backdrop frames the original game symbol. The catalogue remains the source for content and links.
  const featureArt = {
    'grade4-lab/2_1.html': 'battery',
    'grade4-lab/2_2.html': 'bulb',
    'grade4-lab/2_3.html': 'reflection',
    'air-and-combustion.html': 'combustion',
    'herb-cutting-journal/': 'journal',
    'herb-guide/': 'field-notes',
    'fish-breathing-review.html': 'breathing',
    'fish-breathing.html': 'breathing',
    'play.html?game=20': 'seedling'
  };
  const topicArt = {
    'fa-battery-full': 'battery', 'fa-lightbulb': 'bulb', 'fa-plug': 'battery', 'fa-bolt': 'battery',
    'fa-fire': 'combustion', 'fa-sun': 'reflection',
    'fa-seedling': 'seedling', 'fa-leaf': 'field-notes', 'fa-carrot': 'seedling',
    'fa-water': 'aquatic', 'fa-fish': 'aquatic', 'fa-tint': 'aquatic',
    'fa-cloud-rain': 'weather', 'fa-thermometer-half': 'weather', 'fa-icicles': 'weather',
    'fa-mountain': 'landscape', 'fa-map-marked-alt': 'landscape', 'fa-dove': 'wing',
    'fa-balance-scale': 'mechanic', 'fa-balance-scale-right': 'mechanic',
    'fa-cogs': 'mechanic', 'fa-circle-notch': 'mechanic', 'fa-boxes': 'mechanic',
    'fa-flask': 'chemistry', 'fa-syringe': 'chemistry', 'fa-filter': 'chemistry',
    'fa-hand-holding-water': 'chemistry', 'fa-temperature-high': 'chemistry', 'fa-microscope': 'chemistry',
    'fa-star': 'orbit', 'fa-atom': 'orbit', 'fa-gem': 'orbit'
  };

  function describeGameArt(game) {
    const symbol = game.icon?.split(/\s+/).at(-1);
    return featureArt[game.url] || topicArt[symbol] || 'life';
  }

  function makeGameArt(art) {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.classList.add('game-vignette');
    svg.setAttribute('viewBox', '0 0 280 100');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const illustration = document.createElementNS(namespace, 'use');
    illustration.setAttribute('href', '#farm-art-' + art);
    svg.append(illustration);
    return svg;
  }

  function makeGameCard(game) {
    const card = document.createElement('article');
    card.className = 'science-card';
    card.setAttribute('role', 'listitem');
    card.dataset.tone = game.category === 'explore' ? 'explore' : (game.grades[0] || '3');

    const head = document.createElement('div');
    head.className = 'card-top';
    const tile = document.createElement('span');
    tile.className = 'game-icon';
    tile.append(icon(game.icon || 'fas fa-flask'));
    const grade = document.createElement('span');
    grade.className = 'grade-badge';
    grade.textContent = game.gradeLabel;
    const art = describeGameArt(game);
    card.dataset.art = art;
    head.append(makeGameArt(art), tile, grade);

    const title = document.createElement('h3');
    title.textContent = game.title;
    const description = document.createElement('p');
    description.className = 'desc';
    description.textContent = game.description;
    const link = document.createElement('a');
    link.className = 'open-btn';
    link.href = new URL(game.url, site);
    link.setAttribute('aria-label', game.actionLabel + '：' + title.textContent.replace(/^[^A-Za-z0-9\u3400-\u9fff]+/, ''));
    link.append(game.actionLabel, icon(game.actionIcon || 'fas fa-arrow-right'));
    card.append(head, title, description, link);
    return {
      card,
      game,
      keywords: normalized([game.title, game.description, game.gradeLabel].join(' '))
    };
  }

  const entries = games.map(makeGameCard);
  grid.append(...entries.map(entry => entry.card));

  function updateGames() {
    const query = normalized(search.value);
    let visible = 0;
    for (const { card, game, keywords } of entries) {
      const gradeMatches = selectedFilter === 'all' ||
        (selectedFilter === 'explore' ? game.category === 'explore' : game.grades.includes(selectedFilter));
      card.hidden = !gradeMatches;
      if (!card.hidden) card.hidden = !keywords.includes(query);
      if (!card.hidden) visible += 1;
    }
    resultCount.textContent = '顯示' + visible + '項內容';
    clearSearch.hidden = !search.value;
    emptyResults.hidden = visible > 0;
    grid.hidden = visible === 0;
  }

  function selectFilter(filter) {
    selectedFilter = filter;
    for (const button of filterButtons) {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    updateGames();
  }

  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      selectFilter(button.dataset.filter);
      if (reducedMotion.matches || grid.hidden) return;

      grid.getAnimations().forEach(animation => animation.cancel());
      grid.animate([
        { opacity: .84, translate: '0px 5px' },
        { opacity: 1, translate: '0px 0px' }
      ], { duration: 205, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }

  document.getElementById('return-to-farm-map').addEventListener('click', () => {
    const current = filterButtons.find(button => button.dataset.filter === selectedFilter);
    current.focus({ preventScroll: true });
    document.getElementById('farm-grade-filters').scrollIntoView({
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
      block: 'center'
    });
  });

  search.addEventListener('input', updateGames);
  clearSearch.addEventListener('click', () => {
    search.value = '';
    updateGames();
    search.focus();
  });
  document.getElementById('reset-all-filters-btn').addEventListener('click', () => {
    search.value = '';
    selectFilter('all');
    search.focus();
  });
  document.querySelector('[data-explore-link]').addEventListener('click', () => {
    search.value = '';
    selectFilter('explore');
  });
  updateGames();

  const themeButton = document.getElementById('sky-theme-toggle');
  const themeIcon = document.getElementById('sky-theme-icon');
  const themeLabel = document.getElementById('sky-theme-label');
  themeButton.addEventListener('click', () => {
    const night = document.body.classList.toggle('night-mode');
    themeButton.setAttribute('aria-pressed', String(night));
    themeIcon.className = night ? 'fas fa-moon' : 'fas fa-sun';
    themeLabel.textContent = night ? '星夜螢火蟲' : '晨光牧場';
  });

  const quotes = {
    mimi: [
      document.getElementById('mimi-speech').textContent,
      '「呼嚕呼嚕～做實驗時記得先提出猜想，再動手驗證喵！」',
      '「你知道嗎？磁鐵同極會相斥，但罐罐跟橘貓永遠會相吸喔！」',
      '「今天想挑哪一塊農地冒險呢？我已經幫你把種子澆好水囉！」'
    ],
    cream: [
      document.getElementById('cream-speech').textContent,
      '「觀察雲朵的變化，可以找找天氣改變的線索喔！」',
      '「夜晚的星空有好多星座故事，切換右上角的星夜模式看看吧！」',
      '「遇到不懂的自然現象別擔心，一步步探索就是最棒的科學家精神！」'
    ]
  };

  function playPetFeedback(button, speech, cat) {
    if (reducedMotion.matches) return;
    speech.getAnimations().forEach(animation => animation.cancel());
    speech.animate([{ opacity: .55, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 240, easing: 'ease-out' });

    const symbols = cat === 'mimi' ? ['🐾', '🧡', '🌱'] : ['🐾', '💙', '✨'];
    for (const previous of button.querySelectorAll('.pet-spark')) previous.remove();
    for (const [index, symbol] of symbols.entries()) {
      const spark = document.createElement('span');
      spark.className = 'pet-spark';
      spark.setAttribute('aria-hidden', 'true');
      spark.textContent = symbol;
      button.append(spark);
      const drift = (index - 1) * 25;
      const lift = index === 1 ? 65 : 49;
      const tilt = (index - 1) * 13;
      const animation = spark.animate([
        { opacity: 0, translate: '-50% 1px', scale: .55, rotate: '-7deg',
          easing: 'cubic-bezier(.22,1,.36,1)' },
        { opacity: 1, translate: `calc(-50% + ${drift * .32}px) -18px`, scale: 1.06, rotate: `${tilt * .4}deg`,
          offset: .28, easing: 'cubic-bezier(.24,.6,.38,1)' },
        { opacity: .77, translate: `calc(-50% + ${drift * .8}px) -${lift * .78}px`, scale: .92, rotate: `${tilt}deg`,
          offset: .71 },
        { opacity: 0, translate: `calc(-50% + ${drift}px) -${lift}px`, scale: .72, rotate: `${tilt * 1.2}deg` }
      ], { duration: 660 + index * 48 });
      animation.finished.then(() => spark.remove(), () => spark.remove());
    }
  }

  for (const button of document.querySelectorAll('.pet-cat-btn')) {
    const cat = button.dataset.cat;
    const speech = document.getElementById(cat + '-speech');
    let index = 0;
    button.addEventListener('click', () => {
      index = (index + 1) % quotes[cat].length;
      speech.textContent = quotes[cat][index];
      playPetFeedback(button, speech, cat);
    });
  }
})();

(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rest = { translate: '0px 0px', rotate: '0deg', scale: 1 };
  const float = 'cubic-bezier(.22,1,.36,1)';
  const land = 'cubic-bezier(.38,0,.62,1)';
  const profiles = [
    {
      selector: '.welcome-photo',
      duration: 590,
      pressAngle: '-1deg',
      poses: [
        { offset: .29, translate: '0px -7px', rotate: '-1.6deg', scale: 1.026, easing: land },
        { offset: .62, translate: '0px 1px', rotate: '.9deg', scale: .994, easing: float },
        { offset: .83, translate: '0px -1px', rotate: '-.45deg', scale: 1.003, easing: land }
      ]
    },
    {
      selector: '.tree-photo',
      duration: 675,
      pressAngle: '1.4deg',
      poses: [
        { offset: .24, translate: '1px -2px', rotate: '4.3deg', scale: 1.018, easing: land },
        { offset: .52, translate: '-1px 0px', rotate: '-2.8deg', scale: 1, easing: land },
        { offset: .76, translate: '0px -1px', rotate: '1.25deg', scale: 1.004, easing: land }
      ]
    },
    {
      selector: '.footer-photo',
      duration: 720,
      pressAngle: '-1deg',
      poses: [
        { offset: .33, translate: '0px 1px', rotate: '-2.5deg', scale: 1.01, easing: land },
        { offset: .65, translate: '0px 0px', rotate: '1.65deg', scale: 1, easing: land },
        { offset: .84, translate: '0px 0px', rotate: '-.54deg', scale: 1, easing: land }
      ]
    },
    {
      selector: '.footer-nap',
      duration: 645,
      pressAngle: '1.8deg',
      poses: [
        { offset: .19, translate: '0px 2px', rotate: '3.4deg', scale: .985, easing: float },
        { offset: .47, translate: '0px -3px', rotate: '-1.7deg', scale: 1.014, easing: land },
        { offset: .74, translate: '0px .5px', rotate: '.8deg', scale: .997, easing: land }
      ]
    },
    {
      selector: '.portrait',
      duration: 460,
      pressAngle: '-.6deg',
      poses: [
        { offset: .35, translate: '0px -2px', rotate: '-1.5deg', scale: 1.017, easing: land },
        { offset: .68, translate: '0px 0px', rotate: '.8deg', scale: 1, easing: land }
      ]
    }
  ];

  function currentPose(photo) {
    const { translate, rotate, scale } = getComputedStyle(photo);
    return {
      translate: translate === 'none' ? rest.translate : translate,
      rotate: rotate === 'none' ? rest.rotate : rotate,
      scale: scale === 'none' ? rest.scale : scale
    };
  }

  for (const profile of profiles) {
    for (const photo of document.querySelectorAll(profile.selector)) {
      let motion;
      function play(pressed = false) {
        if (reducedMotion.matches || !photo.animate) return;
        const running = motion?.playState === 'running';
        if (running && !pressed) return;

        const start = running ? currentPose(photo) : rest;
        if (running) motion.cancel();

        const frames = [{ ...start, offset: 0, easing: float }];
        if (pressed) {
          frames.push({ offset: .16, translate: '0px 2px', rotate: profile.pressAngle, scale: .965, easing: float });
        }
        for (const pose of profile.poses) {
          frames.push(pressed ? { ...pose, offset: .16 + pose.offset * .84 } : pose);
        }
        frames.push({ ...rest, offset: 1 });
        motion = photo.animate(frames, { duration: profile.duration + (pressed ? 70 : 0) });
      }

      photo.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') play();
      });
      photo.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button === 0) play(true);
      }, { passive: true });
      photo.addEventListener('pointerup', event => {
        if (event.pointerType !== 'mouse' && event.isPrimary) play(true);
      }, { passive: true });
      if (photo.matches('a')) {
        photo.addEventListener('focus', () => {
          if (photo.matches(':focus-visible')) play();
        });
      }
      reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) motion?.cancel();
      });
    }
  }
})();

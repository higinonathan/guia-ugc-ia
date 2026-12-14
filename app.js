'use strict';

(() => {
  const STORAGE_KEY = 'guia-ugc-ia-v1';

  const CLIPS = [
    { n: 2, title: 'Café gelado', sub: 'Produto em cena', duration: '0:15' },
    { n: 4, title: 'Andando e falando', sub: 'Microfone em movimento', duration: '0:10' },
    { n: 1, title: 'Selfie ao sol', sub: 'Luz natural', duration: '0:12' },
    { n: 6, title: 'Em casa', sub: 'Ambiente interno', duration: '0:10' },
    { n: 5, title: 'Rua da cidade', sub: 'Externo urbano', duration: '0:15' },
    { n: 3, title: 'No carro', sub: 'Voz casual', duration: '0:11' }
  ];

  const DEFAULT_SCRIPT = {
    ptQ: 'Como você mantém o mesmo rosto em todos os vídeos de IA?',
    ptA: 'Eu sempre começo com esta foto. Aí eu mudo a pose e mantenho o rosto igual.',
    enQ: 'How do you keep the same face in every AI video?',
    enA: 'I start with this photo every time. Then I change the pose and keep the face the same.'
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // State
  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function saveState(patch) {
    try {
      const next = { ...loadState(), ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  // Toast
  const toastEl = $('#toast');
  let toastTimer;
  function showToast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2300);
  }

  // Clipboard
  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }

  // =========================================================================
  // 0. Theme Toggle (Light / Dark)
  // =========================================================================
  const btnTheme = $('#btn-theme');
  const themeIcon = $('#theme-icon use');
  const themeLabel = $('#theme-label');
  const themeColorMeta = $('meta[name="theme-color"]');

  function applyTheme(theme, persist = false) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    if (themeColorMeta) themeColorMeta.content = mode === 'dark' ? '#141311' : '#f5f3ef';
    if (themeIcon) themeIcon.setAttribute('href', mode === 'dark' ? '#i-sun' : '#i-moon');
    if (themeLabel) themeLabel.textContent = mode === 'dark' ? 'Claro' : 'Escuro';
    if (persist) saveState({ theme: mode });
  }

  applyTheme(document.documentElement.dataset.theme || loadState().theme || 'light', false);
  btnTheme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    showToast(next === 'dark' ? 'Modo escuro ativado.' : 'Modo claro ativado.');
  });

  // =========================================================================
  // 1. Showcase Video Grid & Video Lightbox
  // =========================================================================
  const showcaseGrid = $('#showcase-grid');
  const videoDialog = $('#video-dialog');
  const videoPlayer = $('#video-dialog-player');
  const videoTitle = $('#video-dialog-title');
  const videoCounter = $('#video-counter');
  let activeClipIdx = 0;

  CLIPS.forEach((clip, idx) => {
    const src = `assets/showcase/ugc-${clip.n}.mp4`;
    const poster = `assets/showcase/ugc-${clip.n}.webp`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reel-card';
    btn.setAttribute('aria-label', `Assistir exemplo: ${clip.title} (${clip.duration})`);
    btn.innerHTML = `
      <div class="reel-media">
        <video muted loop playsinline preload="none" poster="${poster}"></video>
        <div class="reel-top">
          <span class="reel-duration">${clip.duration}</span>
          <span class="reel-play-pill"><svg class="icon"><use href="#i-play"/></svg></span>
        </div>
      </div>
      <div class="reel-footer">
        <span class="reel-title">${clip.title}</span>
        <span class="reel-sub">${clip.sub}</span>
      </div>
    `;
    const vid = btn.querySelector('video');
    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!vid.src) vid.src = src;
      vid.play().catch(() => {});
    });
    btn.addEventListener('pointerleave', () => {
      vid.pause();
    });
    btn.addEventListener('click', () => openVideoModal(idx));
    showcaseGrid.appendChild(btn);
  });

  function openVideoModal(index) {
    activeClipIdx = (index + CLIPS.length) % CLIPS.length;
    const clip = CLIPS[activeClipIdx];
    videoTitle.textContent = `${clip.title} · ${clip.duration}`;
    videoCounter.textContent = `${activeClipIdx + 1} / ${CLIPS.length}`;
    videoPlayer.poster = `assets/showcase/ugc-${clip.n}.webp`;
    videoPlayer.src = `assets/showcase/ugc-${clip.n}.mp4`;
    if (!videoDialog.open) videoDialog.showModal();
    videoPlayer.play().catch(() => {});
  }

  function closeVideoModal() {
    videoDialog.close();
  }

  videoDialog.addEventListener('close', () => {
    videoPlayer.pause();
    videoPlayer.removeAttribute('src');
    videoPlayer.load();
  });

  $('#video-dialog-close').addEventListener('click', closeVideoModal);
  videoDialog.addEventListener('click', (e) => {
    if (e.target === videoDialog) closeVideoModal();
  });
  $('#video-prev').addEventListener('click', () => openVideoModal(activeClipIdx - 1));
  $('#video-next').addEventListener('click', () => openVideoModal(activeClipIdx + 1));
  videoDialog.addEventListener('keydown', (e) => {
    if (e.target === videoPlayer) return;
    if (e.key === 'ArrowRight') openVideoModal(activeClipIdx + 1);
    if (e.key === 'ArrowLeft') openVideoModal(activeClipIdx - 1);
  });

  $('#btn-watch-hero').addEventListener('click', () => openVideoModal(0));

  $$('[data-open-video]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetSrc = btn.dataset.openVideo;
      const idx = CLIPS.findIndex((c) => `assets/showcase/ugc-${c.n}.mp4` === targetSrc);
      openVideoModal(idx >= 0 ? idx : 0);
    });
  });

  // =========================================================================
  // 2. Image Lightbox
  // =========================================================================
  const imageDialog = $('#image-dialog');
  const imageDialogImg = $('#image-dialog-img');
  const imageDialogTitle = $('#image-dialog-title');

  $$('[data-lightbox-img]').forEach((el) => {
    el.addEventListener('click', () => {
      imageDialogImg.src = el.dataset.lightboxImg;
      imageDialogImg.alt = el.dataset.lightboxCaption || '';
      imageDialogTitle.textContent = el.dataset.lightboxCaption || 'Referência visual';
      imageDialog.showModal();
    });
  });

  $('#image-dialog-close').addEventListener('click', () => imageDialog.close());
  imageDialog.addEventListener('click', (e) => {
    if (e.target === imageDialog) imageDialog.close();
  });

  // =========================================================================
  // 3. Script Editor & Prompts (PT / EN)
  // =========================================================================
  const scriptQ = $('#script-q');
  const scriptA = $('#script-a');
  const restoreScriptBtn = $('#btn-restore-script');
  const promptCards = $$('.prompt-card');

  const initialState = loadState();
  let globalLang = initialState.lang === 'en' ? 'en' : 'pt';

  scriptQ.value = typeof initialState.scriptQ === 'string' && initialState.scriptQ.trim()
    ? initialState.scriptQ
    : DEFAULT_SCRIPT.ptQ;
  scriptA.value = typeof initialState.scriptA === 'string' && initialState.scriptA.trim()
    ? initialState.scriptA
    : DEFAULT_SCRIPT.ptA;

  function isCustomScript() {
    const q = scriptQ.value.trim();
    const a = scriptA.value.trim();
    return (q && q !== DEFAULT_SCRIPT.ptQ) || (a && a !== DEFAULT_SCRIPT.ptA);
  }

  function renderPrompt(card, lang) {
    const activeLang = lang || card.dataset.lang || globalLang;
    card.dataset.lang = activeLang;
    let text = activeLang === 'en' ? card.dataset.en : card.dataset.pt;

    if (card.dataset.usesScript === 'true') {
      const custom = isCustomScript();
      const qVal = custom
        ? (scriptQ.value.trim() || DEFAULT_SCRIPT.ptQ)
        : (activeLang === 'en' ? DEFAULT_SCRIPT.enQ : DEFAULT_SCRIPT.ptQ);
      const aVal = custom
        ? (scriptA.value.trim() || DEFAULT_SCRIPT.ptA)
        : (activeLang === 'en' ? DEFAULT_SCRIPT.enA : DEFAULT_SCRIPT.ptA);
      text = text.replaceAll('{{Q}}', qVal).replaceAll('{{A}}', aVal);
    }

    card.querySelector('pre').textContent = text;
    card.querySelectorAll('[data-set-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.setLang === activeLang);
    });
  }

  function renderAllPrompts(overrideLang) {
    promptCards.forEach((card) => renderPrompt(card, overrideLang));
    restoreScriptBtn.hidden = !isCustomScript();
  }

  function setGlobalLang(lang) {
    globalLang = lang;
    saveState({ lang });
    $$('[data-global-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.globalLang === lang);
    });
    renderAllPrompts(lang);
  }

  $$('[data-global-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setGlobalLang(btn.dataset.globalLang));
  });

  promptCards.forEach((card) => {
    card.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => renderPrompt(card, btn.dataset.setLang));
    });

    const copyBtn = card.querySelector('.btn-copy');
    copyBtn.addEventListener('click', async () => {
      const text = card.querySelector('pre').textContent;
      const ok = await copyText(text);
      if (ok) {
        copyBtn.classList.add('copied');
        copyBtn.querySelector('use').setAttribute('href', '#i-check');
        copyBtn.querySelector('span').textContent = 'Copiado';
        showToast('Prompt copiado!');
        clearTimeout(copyBtn._t);
        copyBtn._t = setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyBtn.querySelector('use').setAttribute('href', '#i-copy');
          copyBtn.querySelector('span').textContent = 'Copiar';
        }, 1700);
      } else {
        showToast('Selecione o texto para copiar manualmente.');
      }
    });
  });

  function handleScriptInput() {
    saveState({
      scriptQ: scriptQ.value.trim(),
      scriptA: scriptA.value.trim()
    });
    renderAllPrompts();
  }

  scriptQ.addEventListener('input', handleScriptInput);
  scriptA.addEventListener('input', handleScriptInput);

  restoreScriptBtn.addEventListener('click', () => {
    scriptQ.value = DEFAULT_SCRIPT.ptQ;
    scriptA.value = DEFAULT_SCRIPT.ptA;
    handleScriptInput();
    showToast('Roteiro de exemplo restaurado.');
  });

  setGlobalLang(globalLang);

  // Copy all 18 prompts
  async function copyAllPrompts() {
    const allText = promptCards
      .map((card) => {
        const title = card.querySelector('.prompt-meta').textContent.trim().replace(/\s+/g, ' ');
        const body = card.querySelector('pre').textContent.trim();
        return `### ${title}\n${body}`;
      })
      .join('\n\n');
    const ok = await copyText(allText);
    showToast(ok ? 'Todos os 18 prompts foram copiados!' : 'Não foi possível copiar automaticamente.');
  }

  $('#btn-copy-all').addEventListener('click', copyAllPrompts);
  $('#btn-copy-all-hero').addEventListener('click', copyAllPrompts);

  // =========================================================================
  // 4. Checklist Progress & Chapters Accordion
  // =========================================================================
  const checkboxes = $$('[data-step]');
  const chapters = $$('[data-chapter]');
  const globalRing = $('#global-ring');
  const globalPct = $('#global-pct');
  const doneCountEl = $('#done-count');
  const doneBanner = $('#done-banner');
  const btnResume = $('#btn-resume');
  const btnExpandAll = $('#btn-expand-all');

  const savedDone = Array.isArray(initialState.done) ? initialState.done : [];
  checkboxes.forEach((box) => {
    box.checked = savedDone.includes(box.dataset.step);
  });

  function updateProgress(shouldSave = false) {
    const doneIds = checkboxes.filter((b) => b.checked).map((b) => b.dataset.step);
    const total = checkboxes.length;
    const count = doneIds.length;
    const pct = Math.round((count / total) * 100);

    if (shouldSave) saveState({ done: doneIds });

    doneCountEl.textContent = count;
    globalPct.textContent = `${pct}%`;
    globalRing.style.strokeDashoffset = 100 - pct;
    doneBanner.hidden = count !== total;

    btnResume.textContent = count === total ? 'Revisar' : count > 0 ? 'Continuar' : 'Começar';

    checkboxes.forEach((box) => {
      box.closest('.step-card').classList.toggle('checked', box.checked);
    });

    chapters.forEach((chap) => {
      const chapBoxes = $$('[data-step]', chap);
      const chapDone = chapBoxes.filter((b) => b.checked).length;
      const complete = chapDone === chapBoxes.length;
      chap.classList.toggle('is-complete', complete);
      chap.querySelector('[data-chapter-count]').textContent = complete ? `✓ ${chapDone}/${chapBoxes.length}` : `${chapDone}/${chapBoxes.length}`;

      const navCount = $(`[data-nav-count="${chap.id}"]`);
      if (navCount) {
        navCount.textContent = complete ? '✓' : `${chapDone}/${chapBoxes.length}`;
        navCount.classList.toggle('done', complete);
      }
    });

    if (shouldSave && count === total) {
      showToast('Todos os 27 passos concluídos!');
    }
  }

  checkboxes.forEach((box) => {
    box.addEventListener('change', () => updateProgress(true));
  });

  function setChapterExpanded(chap, open) {
    const btn = chap.querySelector('.chapter-header');
    const body = chap.querySelector('.chapter-body');
    btn.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    const anyHidden = chapters.some((c) => c.querySelector('.chapter-body').hidden);
    btnExpandAll.textContent = anyHidden ? 'Expandir tudo' : 'Recolher tudo';
  }

  chapters.forEach((chap) => {
    const btn = chap.querySelector('.chapter-header');
    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      setChapterExpanded(chap, !isOpen);
    });
  });

  btnExpandAll.addEventListener('click', () => {
    const anyHidden = chapters.some((c) => c.querySelector('.chapter-body').hidden);
    chapters.forEach((c) => setChapterExpanded(c, anyHidden));
  });

  btnResume.addEventListener('click', () => {
    const nextBox = checkboxes.find((b) => !b.checked) || checkboxes[0];
    const chap = nextBox.closest('[data-chapter]');
    setChapterExpanded(chap, true);
    const stepCard = nextBox.closest('.step-card');
    stepCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('#btn-print').addEventListener('click', () => {
    chapters.forEach((c) => setChapterExpanded(c, true));
    window.print();
  });

  $('#btn-reset').addEventListener('click', () => {
    if (!confirm('Deseja zerar todos os passos marcados neste dispositivo?')) return;
    checkboxes.forEach((b) => { b.checked = false; });
    updateProgress(true);
    showToast('Progresso zerado.');
  });

  // Sidebar navigation
  $$('[data-nav]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(link.dataset.nav);
      if (!target) return;
      setChapterExpanded(target, true);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Scroll progress & active chapter highlight
  const scrollBar = $('#scroll-progress');
  let rafId = 0;

  function onScroll() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      scrollBar.style.transform = `scaleX(${ratio})`;

      let currentChap = chapters[0];
      for (const chap of chapters) {
        if (chap.getBoundingClientRect().top < 180) {
          currentChap = chap;
        }
      }
      $$('[data-nav]').forEach((link) => {
        if (link.dataset.nav === currentChap.id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  updateProgress(false);
  onScroll();
})();

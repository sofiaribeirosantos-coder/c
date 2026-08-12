// script.js
// Versão atualizada:
// - Abas: Nossa História e Músicas
// - Nossa História: 4 slots de foto, cada um com legenda embaixo; texto geral da história
// - Músicas: mantido como antes (3 entradas: sobre você, sobre mim, nosso amor)
// - Tema claro/escuro (persistente no localStorage)
// - Todos os dados são salvos no localStorage (atenção ao espaço com arquivos grandes)

(() => {
  // Keys
  const HISTORY_PHOTOS_KEY = 'meuamor_history_photos_v1';
  const HISTORY_TEXT_KEY = 'meuamor_history_text_v1';
  const MUSIC_KEY = 'meuamor_music_v1';
  const THEME_KEY = 'meuamor_theme_v1';

  /* ------------------ Tabs ------------------ */
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabSections = document.querySelectorAll('.tab-section');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelector('.tab-btn.active')?.classList.remove('active');
      btn.classList.add('active');
      const target = btn.dataset.target;
      tabSections.forEach(sec => {
        if (sec.id === target) sec.classList.add('active');
        else sec.classList.remove('active');
      });
    });
  });

  /* ------------------ Theme (dark/light) ------------------ */
  const themeToggle = document.getElementById('themeToggle');
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      themeToggle.setAttribute('aria-pressed', 'true');
    } else {
      root.removeAttribute('data-theme');
      themeToggle.setAttribute('aria-pressed', 'false');
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  }

  // Init theme
  const savedTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  /* ------------------ Nossa História (4 slots + caption + text) ------------------ */
  const historyPhotosEl = document.getElementById('historyPhotos');
  const historyTextarea = document.getElementById('historyTextarea');
  const saveHistoryTextBtn = document.getElementById('saveHistoryText');
  const clearHistoryBtn = document.getElementById('clearHistory');

  // historyPhotos: array length 4 of { id, dataUrl, caption } or null
  let historyPhotos = loadJSON(HISTORY_PHOTOS_KEY, [null, null, null, null]);
  const historyText = loadJSON(HISTORY_TEXT_KEY, '');
  historyTextarea.value = historyText || '';

  function buildHistorySlots() {
    historyPhotosEl.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const slotWrap = document.createElement('div');
      slotWrap.className = 'history-slot' + (historyPhotos[i] ? '' : ' empty');
      slotWrap.setAttribute('aria-label', `Slot de foto ${i + 1}`);

      const slotBody = document.createElement('div');
      slotBody.className = 'slot-body';

      const input = document.createElement('input');
      input.className = 'slot-input';
      input.type = 'file';
      input.accept = 'image/*';
      input.dataset.index = i;

      // file change handler
      input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const dataUrl = await toDataURL(file);
          historyPhotos[i] = { id: Date.now() + Math.random(), dataUrl, caption: (historyPhotos[i] && historyPhotos[i].caption) ? historyPhotos[i].caption : '' };
          saveJSON(HISTORY_PHOTOS_KEY, historyPhotos);
          buildHistorySlots();
        } catch (err) {
          console.error('Erro ao ler imagem do history:', err);
        }
      });

      if (historyPhotos[i]) {
        const img = document.createElement('img');
        img.src = historyPhotos[i].dataUrl;
        img.alt = `Momento ${i + 1}`;
        slotBody.appendChild(img);
      } else {
        const placeholder = document.createElement('div');
        placeholder.style.padding = '8px';
        placeholder.textContent = 'Adicionar foto';
        placeholder.className = 'placeholder';
        slotBody.appendChild(placeholder);
      }

      // caption textarea under each photo
      const caption = document.createElement('textarea');
      caption.className = 'slot-caption';
      caption.placeholder = 'Escreva uma legenda para esta foto...';
      caption.rows = 2;
      caption.value = historyPhotos[i] && historyPhotos[i].caption ? historyPhotos[i].caption : '';

      caption.addEventListener('change', () => {
        if (!historyPhotos[i]) {
          // if there's no image, still save caption as empty or create object with null image
          historyPhotos[i] = { id: Date.now() + Math.random(), dataUrl: null, caption: caption.value || '' };
        } else {
          historyPhotos[i].caption = caption.value || '';
        }
        saveJSON(HISTORY_PHOTOS_KEY, historyPhotos);
      });

      // remove button (if image exists)
      if (historyPhotos[i]) {
        const actions = document.createElement('div');
        actions.className = 'slot-actions';
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.textContent = 'Remover';
        removeBtn.title = 'Remover foto';
        removeBtn.className = 'btn ghost';
        removeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!confirm('Remover esta foto da nossa história?')) return;
          historyPhotos[i] = { id: Date.now() + Math.random(), dataUrl: null, caption: '' };
          saveJSON(HISTORY_PHOTOS_KEY, historyPhotos);
          buildHistorySlots();
        });
        actions.appendChild(removeBtn);
        slotWrap.appendChild(actions);
      }

      // clicking opens file chooser
      slotWrap.addEventListener('click', (ev) => {
        // avoid clicking when interacting with textarea or buttons
        if (ev.target.tagName.toLowerCase() === 'textarea' || ev.target.tagName.toLowerCase() === 'button' || ev.target.classList.contains('slot-input')) return;
        input.click();
      });

      slotWrap.appendChild(input);
      slotWrap.appendChild(slotBody);
      slotWrap.appendChild(caption);

      historyPhotosEl.appendChild(slotWrap);
    }
  }

  buildHistorySlots();

  saveHistoryTextBtn.addEventListener('click', () => {
    const txt = historyTextarea.value.trim();
    saveJSON(HISTORY_TEXT_KEY, txt);
    alert('História salva localmente no navegador.');
  });

  clearHistoryBtn.addEventListener('click', () => {
    if (!confirm('Limpar as 4 fotos e o texto da nossa história?')) return;
    historyPhotos = [null, null, null, null];
    saveJSON(HISTORY_PHOTOS_KEY, historyPhotos);
    saveJSON(HISTORY_TEXT_KEY, '');
    historyTextarea.value = '';
    buildHistorySlots();
  });

  /* ------------------ Músicas (3 entradas) ------------------ */
  const musicItems = document.querySelectorAll('.music-item');
  let musicEntries = loadJSON(MUSIC_KEY, [
    { audio: null, reason: '' },
    { audio: null, reason: '' },
    { audio: null, reason: '' }
  ]);

  function renderMusicItems() {
    musicItems.forEach(item => {
      const idx = Number(item.dataset.index);
      const entry = musicEntries[idx] || { audio: null, reason: '' };

      const fileInput = item.querySelector('.music-file-input');
      const reasonEl = item.querySelector('.music-reason');
      const playerWrapper = item.querySelector('.music-player-wrapper');

      reasonEl.value = entry.reason || '';
      playerWrapper.innerHTML = '';
      if (entry.audio) {
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.src = entry.audio;
        playerWrapper.appendChild(audio);
      } else {
        playerWrapper.innerHTML = '<p class="muted">Nenhuma música adicionada.</p>';
      }

      // file input change
      fileInput.onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          const dataUrl = await toDataURL(f);
          musicEntries[idx] = { ...(musicEntries[idx] || {}), audio: dataUrl, reason: (reasonEl.value || '') };
          saveJSON(MUSIC_KEY, musicEntries);
          renderMusicItems();
        } catch (err) {
          console.error('Erro lendo áudio:', err);
        }
      };

      // clear button
      const clearBtn = item.querySelector('.btn-clear-music');
      clearBtn.onclick = () => {
        if (!confirm('Remover esta música?')) return;
        musicEntries[idx] = { audio: null, reason: '' };
        saveJSON(MUSIC_KEY, musicEntries);
        renderMusicItems();
      };

      // save reason
      const saveBtn = item.querySelector('.btn-save-music');
      saveBtn.onclick = () => {
        musicEntries[idx] = { ...(musicEntries[idx] || {}), reason: reasonEl.value || '' };
        saveJSON(MUSIC_KEY, musicEntries);
        alert('Música e razão salvas localmente.');
        renderMusicItems();
      };
    });
  }

  renderMusicItems();

  /* ------------------ Helpers ------------------ */
  function toDataURL(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
  }

  function saveJSON(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (err) {
      console.error('Erro ao salvar no localStorage:', err);
      alert('Não foi possível salvar (localStorage cheio?). Tente remover arquivos maiores.');
    }
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error('Erro ao ler localStorage:', err);
      return fallback;
    }
  }
})();

'use strict';

(() => {
  const storageKey = 'chinese-study-palette';
  const palettes = [
    ['jade', 'Киноварь и нефрит'],
    ['porcelain', 'Кобальт и фарфор'],
    ['plum', 'Слива и розовый кварц'],
    ['amber', 'Янтарь и бирюза'],
    ['pine', 'Хвоя и мята']
  ];
  const modeKey = 'chinese-study-mode';
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  let selected = 'jade';
  let explicitMode;
  try {
    const mode = localStorage.getItem(modeKey);
    if (mode === 'dark' || mode === 'light') explicitMode = mode;
    const saved = localStorage.getItem(storageKey);
    if (palettes.some(([id]) => id === saved)) selected = saved;
  } catch {}
  const root = document.documentElement;
  root.dataset.studyPalette = selected;
  root.dataset.studyMode = explicitMode || (systemDark.matches ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.querySelector('#palettePicker');
    const choices = picker.querySelector('#paletteChoices');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const apply = id => {
      document.documentElement.dataset.studyPalette = id;
      themeColor.content = getComputedStyle(document.documentElement).getPropertyValue('--vermilion').trim();
    };

    choices.innerHTML = palettes.map(([id, name]) => `
      <label class="palette-choice" data-study-palette="${id}">
        <input type="radio" name="studyPalette" value="${id}" ${id === selected ? 'checked' : ''}>
        <span class="palette-swatches" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>${name}</span>
      </label>`).join('');

    const modeButton = document.querySelector('#toggleStudyMode');
    function applyMode() {
      const isDark = (explicitMode || (systemDark.matches ? 'dark' : 'light')) === 'dark';
      root.dataset.studyMode = isDark ? 'dark' : 'light';
      const label = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
      modeButton.title = label;
      modeButton.setAttribute('aria-label', label);
      modeButton.firstElementChild.textContent = isDark ? '☀' : '☾';
      apply(selected);
    }
    modeButton.onclick = () => {
      explicitMode = root.dataset.studyMode === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(modeKey, explicitMode); } catch {}
      applyMode();
    };
    systemDark.addEventListener('change', applyMode);
    applyMode();
    document.querySelector('#openPalette').onclick = () => picker.showModal();
    picker.querySelector('#closePalette').onclick = () => picker.close();
    choices.onchange = event => {
      selected = event.target.value;
      apply(selected);
      try { localStorage.setItem(storageKey, selected); } catch {}
    };
  });
})();

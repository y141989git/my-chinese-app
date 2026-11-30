'use strict';

window.HskWords = (() => {
  const levels = [4, 5, 6];
  const order = new Intl.Collator('en', { sensitivity: 'base' });
  let level = 4;
  const columns = ['Слово', 'Пиньинь', 'Перевод'];
  const hiddenColumns = new Set();
  let scroll = {top: 0, left: 0};
  let lists;
  let loadError = false;
  let loading;

  function html(marks) {
    const words = lists?.[level] || [];
    const known = words.filter(([word]) => marks[level + ':' + word]).length;
    return `<section id="hskWords">
      <h1>Слова HSK</h1>
      <nav class="hsk-levels" aria-label="Уровень HSK">${levels.map(n => `
        <button type="button" data-hsk-level="${n}" aria-pressed="${n === level}" class="${n === level ? 'active' : ''}">HSK ${n}</button>`).join('')}</nav>
      ${!lists ? (loadError ? '<p>Список не загрузился.</p><button type="button" id="retryHsk">Повторить</button>' : '<p role="status">Загружаю слова…</p>') : `
        <p id="hskCount" role="status">Помню ${known} из ${words.length}</p>
        <p class="sub">${level === 6 && lists.exam6 ? 'Экзаменационный список HSK 2.0' : 'Лексика учебников HSK Standard Course'}</p>
        <div class="hsk-table-scroll" tabindex="0" role="region" aria-label="Прокрутка словаря HSK"><table class="hsk-word-table" data-hidden-columns="${[...hiddenColumns].join(' ')}" aria-label="Слова HSK ${level}">
          <thead><tr>${columns.map((name, index) => `<th scope="col"><button type="button" data-hsk-column="${index}"
            aria-label="Показывать: ${name}" aria-pressed="${!hiddenColumns.has(index)}">${name}</button></th>`).join('')}<th scope="col">Помню</th></tr></thead>
          <tbody>${words.map(([word, pinyin, translation]) => `<tr>
            <th scope="row" lang="zh-Hans"><span>${esc(word)}</span></th>
            <td><span>${esc(pinyin)}</span></td><td><span>${esc(translation)}</span></td>
            <td><label class="hsk-check"><input type="checkbox" aria-label="Помню ${esc(word)}" data-hsk-word="${esc(word)}" ${marks[level + ':' + word] ? 'checked' : ''}></label></td>
          </tr>`).join('')}</tbody>
        </table></div>`}
    </section>`;
  }

  function bind(marks, onChange, redraw) {
    const root = document.querySelector('#hskWords');
    const viewport = root.querySelector('.hsk-table-scroll');
    if (viewport) {
      viewport.scrollTop = scroll.top;
      viewport.scrollLeft = scroll.left;
      viewport.onscroll = () => {
        scroll = {top: viewport.scrollTop, left: viewport.scrollLeft};
      };
    }

    function load() {
      if (loading) return;
      loadError = false;
      loading = fetch('/hsk-words.json?v=1').then(response => {
        if (!response.ok) throw Error('HSK dictionary unavailable');
        return response.json();
      }).then(result => {
        for (const n of levels) result[n].sort((a, b) => order.compare(a[1], b[1]) || a[0].localeCompare(b[0], 'zh'));
        lists = result;
      }).catch(() => { loadError = true; }).finally(() => {
        loading = null;
        redraw();
      });
    }

    if (!lists && !loadError) load();
    root.onclick = event => {
      const row = event.target.closest('.hsk-word-table tbody tr');
      if (row) {
        if (!event.target.closest('.hsk-check') && !window.getSelection()?.toString()) {
          row.querySelector('[data-hsk-word]').click();
        }
        return;
      }

      const button = event.target.closest('button');
      if (button?.id === 'retryHsk') { load(); redraw(); return; }
      if (button?.dataset.hskColumn !== undefined) {
        const column = Number(button.dataset.hskColumn);
        if (hiddenColumns.has(column)) hiddenColumns.delete(column);
        else hiddenColumns.add(column);
        button.setAttribute('aria-pressed', String(!hiddenColumns.has(column)));
        viewport.querySelector('table').dataset.hiddenColumns = [...hiddenColumns].join(' ');
        return;
      }
      const next = Number(button?.dataset.hskLevel);
      if (!levels.includes(next) || next === level) return;
      level = next;
      scroll = {top: 0, left: 0};
      redraw();
      document.querySelector(`[data-hsk-level="${level}"]`)?.focus({preventScroll: true});
    };

    root.onchange = event => {
      const word = event.target.dataset.hskWord;
      if (!word) return;
      onChange(level + ':' + word, event.target.checked);
      const words = lists[level];
      const known = words.filter(([entry]) => marks[level + ':' + entry]).length;
      root.querySelector('#hskCount').textContent = `Помню ${known} из ${words.length}`;
    };
  }

  return {html, bind, getLevel: () => level, setLevel: n => { if (levels.includes(n)) level = n; }};
})();

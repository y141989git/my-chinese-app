'use strict';

window.EquipmentVocabulary = (() => {
  const categories = [
    ['Насосы и компрессоры', /泵|压缩机|风机/],
    ['Клапаны и арматура', /阀|疏水器|执行器/],
    ['Трубы и соединения', /管道|管路|管件|法兰|弯头|三通|接头|软管|垫片/],
    ['Танки и ёмкости', /储罐|罐|奶仓|容器|料仓|料斗/],
    ['Нагрев, охлаждение и пастеризация', /杀菌机|灭菌机|巴氏杀菌|换热|热交换|冷却器|制冷|蒸汽发生器/],
    ['Фильтрация и переработка', /过滤器|滤芯|超滤|均质机|分离机|离心机|搅拌|混合机|反渗透|清洗系统|CIP/i],
    ['Розлив и упаковка', /灌装|包装机|封口机|贴标机|输送带|输送机|码垛/],
    ['Электрика и КИП', /电箱|电柜|配电|电缆|传感器|流量计|压力表|温度计|控制柜|电机|变频器|仪表/],
    ['Подъём и перемещение', /起重机|吊车|塔吊|叉车|葫芦|吊具|吊带|手拉葫芦|行车/],
    ['Инструменты и крепёж', /扳手|钻头|电钻|焊机|磨机|螺栓|螺母|卡尺|水平仪|工具|丝锥/],
    ['Прочее оборудование', null]
  ];
  let category = null;
  let selected = '';
  let source;
  let groups;

  function prepare(records) {
    if (source === records) return;
    source = records;
    const terms = new Map();
    for (const entry of records) {
      const zh = entry.zh.trim();
      const tagged = entry.tags.includes('Оборудование');
      const matching = categories.flatMap(([, pattern], index) => pattern?.test(zh) ? [index] : []);
      if (!tagged && (!entry.work || !matching.length)) continue;
      if (!zh || zh.length > 16 || /[\s，。！？、；：,.!?…/（）():]/.test(zh)) continue;
      if (!terms.has(zh) || !terms.get(zh).entry.ru) {
        terms.set(zh, {entry, matching: matching.length ? matching : [categories.length - 1]});
      }
    }
    groups = categories.map((_, index) => [...terms.values()]
      .filter(term => term.matching.includes(index)).map(term => term.entry)
      .sort((a, b) => a.py.localeCompare(b.py, 'en')));
  }

  function matches(term) {
    const key = term.zh.trim();
    const found = new Map();
    function add(item) {
      const zh = item.zh?.trim();
      if (!zh || zh === key || !zh.includes(key)) return;
      const normalized = norm(zh);
      const current = found.get(normalized);
      if (!current || (!current.ru && item.ru)) found.set(normalized, item);
    }
    for (const item of term.examples) add(item);
    for (const entry of source) {
      add(entry);
      for (const item of entry.examples) add(item);
    }
    return [...found.values()];
  }

  function html(records) {
    prepare(records);
    const terms = groups[category] || [];
    const term = terms.find(entry => entry.id === selected);
    const examples = term ? matches(term) : [];
    return `<section id="equipmentVocabulary" class="panel">
      <h1>Оборудование</h1>
      <div class="topic-strip" aria-label="Категории оборудования">${categories.map(([label], i) => groups[i].length ? `
        <button type="button" data-equipment-category="${i}" class="${category === i ? 'active' : ''}" aria-pressed="${category === i}">${label} · ${groups[i].length}</button>` : '').join('')}</div>
      ${category === null ? '' : `<label class="equipment-select">Термин
        <select id="equipmentTerm"><option value="">Выбери слово</option>${terms.map(entry => `
          <option value="${esc(entry.id)}" ${entry.id === selected ? 'selected' : ''}>${esc(entry.zh)} · ${esc(entry.py)} · ${esc(entry.ru)}</option>`).join('')}</select></label>`}
      ${term ? `<h2 lang="zh-Hans">${esc(term.zh)}</h2><p class="py">${esc(term.py)}</p><p>${esc(term.ru)}</p>
        <h3>Упоминания в базе · ${examples.length}</h3>
        ${examples.length ? examples.map(item => `<article class="example"><div lang="zh-Hans" class="zh">${esc(item.zh)}</div>
          ${item.py ? `<p class="py">${esc(item.py)}</p>` : ''}
          ${item.ru ? `<div>${esc(item.ru)}</div>` : ''}</article>`).join('') : '<p class="sub">Других фраз с этим словом пока нет.</p>'}` : ''}
    </section>`;
  }

  function bind(redraw) {
    const root = document.querySelector('#equipmentVocabulary');
    root.querySelectorAll('[data-equipment-category]').forEach(button => {
      button.onclick = () => {
        category = Number(button.dataset.equipmentCategory);
        selected = '';
        redraw();
        document.querySelector('#equipmentTerm')?.focus({preventScroll:true});
      };
    });
    const terms = root.querySelector('#equipmentTerm');
    if (terms) terms.onchange = () => {
      selected = terms.value;
      redraw();
      document.querySelector('#equipmentTerm')?.focus({preventScroll:true});
    };
  }

  return {html, bind};
})();

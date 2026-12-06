/* Interactive, source-backed Transformers map. No model is loaded or executed. */
(function (root) {
  'use strict';
  const data = root.PageGuideTransformersData;
  const byId = new Map(data.nodes.map(node => [node.id, node]));
  const stageFor = id => data.stages.find(stage => stage.nodes.includes(id));
  const symbols = { input: '◉', service: '⚙', tool: '◆', process: '◇', output: '■' };
  const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const attribute = value => escape(value);
  const related = id => data.edges.filter(edge => edge.from === id || edge.to === id);

  function nodeMarkup(node, selected) {
    return `<button type="button" class="tf-node" data-tf-node="${node.id}" data-kind="${node.kind}" style="--tf-color:${node.color}" aria-pressed="${selected === node.id}" aria-label="${node.id} ${attribute(node.label)}: show source code" title="${attribute(node.file)}"><span class="tf-node-title"><span class="tf-node-symbol" aria-hidden="true">${symbols[node.kind]}</span>${escape(node.label)}<span class="tf-number">[${node.id}]</span></span><span class="tf-path">${escape(node.file)}</span></button>`;
  }
  function connectionMarkup(edge, selected) {
    const from = byId.get(edge.from), to = byId.get(edge.to);
    const target = selected === edge.to ? from : to;
    return `<button type="button" class="tf-connection" data-tf-select="${target.id}" style="--tf-color:${from.color}" aria-label="Show source for ${attribute(target.label)}; ${attribute(edge.label)}"><span>[${from.id}]→[${to.id}]</span> ${escape(from.label)} · ${escape(edge.label)} · ${escape(to.label)}</button>`;
  }
  function sourceMarkup(node, excerptIndex) {
    const excerpt = node.excerpts[excerptIndex];
    const highlight = new Set(excerpt.focus);
    const code = excerpt.lines.map((line, offset) => {
      const number = excerpt.start + offset;
      const html = root.PageGuideSyntax ? root.PageGuideSyntax.highlight(line) : escape(line || ' ');
      return `<span class="tf-line" data-line="${number}"${highlight.has(number) ? ' data-highlight="true"' : ''}><span class="tf-ln">${number}</span><code>${html}</code></span>`;
    }).join('');
    const components = data.nodes.map(item => `<option value="${item.id}"${item.id === node.id ? ' selected' : ''}>[${item.id}] ${escape(item.label)}</option>`).join('');
    const excerpts = node.excerpts.map((item, index) => `<option value="${index}"${index === excerptIndex ? ' selected' : ''}>${escape(item.label)}</option>`).join('');
    return `<section class="tf-source" tabindex="-1" style="--tf-color:${node.color}" aria-label="Source evidence for ${attribute(node.label)}"><div class="tf-source-toolbar"><strong>SOURCE EVIDENCE · [${node.id}] ${escape(node.label)}</strong><div class="tf-source-controls"><select data-tf-component aria-label="Source component">${components}</select>${node.excerpts.length > 1 ? `<select data-tf-excerpt aria-label="Source excerpt">${excerpts}</select>` : ''}</div></div><a class="tf-source-path" href="${attribute(excerpt.url)}" target="_blank" rel="noopener noreferrer">${escape(excerpt.file)} · L${excerpt.start}–L${excerpt.end} ↗</a><div class="tf-source-grid"><pre class="tf-code" tabindex="0" role="region" aria-label="${attribute(excerpt.file)} lines ${excerpt.start} through ${excerpt.end}">${code}</pre><div class="tf-source-note"><strong>SOURCE-BACKED EXPLANATION</strong><span class="tf-symbol-name">${escape(node.symbol)}</span><p>${escape(node.note)}</p><a href="${attribute(excerpt.url.split('#')[0])}" target="_blank" rel="noopener noreferrer">Full file on GitHub ↗</a></div></div></section>`;
  }
  function content(state) {
    const selected = byId.get(state.node), selectedStage = selected && stageFor(selected.id);
    const visible = data.stages.filter(stage => selected ? stage.id === selectedStage.id : !state.stage || stage.id === state.stage);
    const stages = visible.map(stage => {
      const ids = selected ? [selected.id] : stage.nodes;
      return `<section class="tf-stage" data-tf-stage="${stage.id}"><h4 class="tf-stage-title">${stage.number} · ${escape(stage.label.toUpperCase())}</h4><div class="tf-cards">${ids.map(id => nodeMarkup(byId.get(id), state.node)).join('')}</div></section>`;
    }).join('');
    const tabs = data.stages.map(stage => `<button type="button" class="tf-stage-tab" data-tf-stage-filter="${stage.id}" style="--tf-color:${stage.color}" aria-pressed="${stage.id === (selectedStage ? selectedStage.id : state.stage)}">${stage.number} ${escape(stage.label)}</button>`).join('');
    const connections = selected ? related(selected.id) : data.edges.filter(edge => stageFor(edge.from).id !== stageFor(edge.to).id);
    return `<div class="tf-heading"><h3>TRANSFORMERS ARCHITECTURE: LOADING, INFERENCE, MODEL INTERNALS, AND TRAINING</h3><div class="tf-meta">SYSTEM MAP · ${data.nodes.length} components · ${data.edges.length} relationships · ${data.tag}</div><div class="tf-status" role="status" tabindex="-1">${selected ? `COMPONENT [${selected.id}] · ${escape(selected.label)} · source code below` : 'Select a numbered component to inspect the file and code behind it.'}</div></div><div class="tf-toolbar"><div class="tf-stage-tabs" role="group" aria-label="Architecture stages">${tabs}</div><button type="button" class="tf-overview" data-tf-action="overview"${state.node || state.stage ? '' : ' disabled'}>← All components</button></div><div class="tf-scroll"><div class="tf-canvas${selected ? ' tf-detail' : ''}">${stages}<svg class="tf-wires" aria-hidden="true"></svg></div></div><div class="tf-connections"><span class="tf-section-label">${selected ? 'Direct connections' : 'Stage handoffs'}</span><div class="tf-connection-list">${connections.map(edge => connectionMarkup(edge, state.node)).join('')}</div></div>${selected ? sourceMarkup(selected, state.excerpt) : ''}<div class="tf-footer"><p>${escape(data.scope)}</p><p>Select a card or its number · 0 resets the map · Esc returns to overview · Pan the map horizontally on small screens.</p><p>Unmodified excerpts: <a href="https://github.com/${data.repository}/tree/${data.revision}" target="_blank" rel="noopener noreferrer">Hugging Face Transformers ${data.tag} · ${data.revision.slice(0, 12)} ↗</a> · <a href="examples/transformers/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0</a>. Line numbers refer to this pinned version. No inference or training is executed here.</p></div>`;
  }
  function render() {
    return '<p class="answer"><span class="q">explain ▸</span> <b>How Transformers fits together:</b> follow loading, generation, Llama, and the training branch. Click a component’s number to see its source code.</p><div class="tf-demo" role="region" aria-label="Transformers architecture and source evidence">' + content({ node: null, stage: null, excerpt: 0 }) + '</div>';
  }
  function mount(host) {
    const element = host.querySelector('.tf-demo');
    let state = { node: null, stage: null, excerpt: 0 }, frame = 0, disposed = false;
    const namespace = 'http://www.w3.org/2000/svg';
    function svgElement(name, attributes, text) {
      const result = document.createElementNS(namespace, name);
      Object.entries(attributes).forEach(([key, value]) => result.setAttribute(key, String(value)));
      if (text !== undefined) result.textContent = text;
      return result;
    }
    function schedule() { if (!disposed && !frame) frame = requestAnimationFrame(draw); }
    function draw() {
      frame = 0;
      if (disposed || !element.isConnected) return;
      const canvas = element.querySelector('.tf-canvas'), svg = element.querySelector('.tf-wires');
      const bounds = canvas.getBoundingClientRect();
      svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
      if (state.node || !bounds.width) return;
      data.edges.forEach((edge, index) => {
        const from = canvas.querySelector(`[data-tf-node="${edge.from}"]`), to = canvas.querySelector(`[data-tf-node="${edge.to}"]`);
        if (!from || !to) return;
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        const firstStage = from.closest('.tf-stage').getBoundingClientRect(), lastStage = to.closest('.tf-stage').getBoundingClientRect();
        const same = stageFor(edge.from).id === stageFor(edge.to).id;
        let sx, sy, ex, ey, route, labelX, labelY, direction;
        if (same && b.left > a.left) {
          sx = a.right - bounds.left + 3; sy = a.top - bounds.top + a.height / 2;
          ex = b.left - bounds.left - 5; ey = b.top - bounds.top + b.height / 2;
          route = `M ${sx} ${sy} H ${ex}`; labelX = (sx + ex) / 2; labelY = sy - 10; direction = 'right';
        } else if (same) {
          sx = a.left - bounds.left + a.width / 2; sy = a.bottom - bounds.top + 2;
          ex = b.left - bounds.left + b.width / 2; ey = b.bottom - bounds.top + 2;
          const lane = firstStage.bottom - bounds.top - 9;
          route = `M ${sx} ${sy} V ${lane} H ${ex} V ${ey}`;
          labelX = (sx + ex) / 2; labelY = lane - 4; direction = 'up';
        } else {
          const down = b.top > a.top;
          sx = a.left - bounds.left + a.width / 2; sy = (down ? a.bottom + 2 : a.top - 2) - bounds.top;
          ex = b.left - bounds.left + b.width / 2 + ((index % 3) - 1) * 5; ey = b.top - bounds.top - 4;
          const leave = (down ? firstStage.bottom + 18 : firstStage.top - 18) - bounds.top;
          const enter = lastStage.top - bounds.top - 16;
          const corridor = edge.from === 6 ? bounds.width - 10 : 10 + (index % 3) * 5;
          route = `M ${sx} ${sy} V ${leave} H ${corridor} V ${enter} H ${ex} V ${ey}`;
          labelX = (sx + corridor) / 2; labelY = leave - 4; direction = 'down';
        }
        const color = byId.get(edge.from).color;
        const group = svgElement('g', { stroke: color, 'stroke-width': 1, opacity: .8 });
        group.appendChild(svgElement('path', { d: route, 'stroke-dasharray': '3 3', 'data-tf-route': `${edge.from}-${edge.to}` }));
        group.appendChild(svgElement('rect', { x: sx - 2, y: sy - 2, width: 4, height: 4, fill: color, stroke: 'none' }));
        const arrow = direction === 'right' ? `M ${ex - 6} ${ey - 4} L ${ex} ${ey} L ${ex - 6} ${ey + 4}` : direction === 'up' ? `M ${ex - 4} ${ey + 6} L ${ex} ${ey} L ${ex + 4} ${ey + 6}` : `M ${ex - 4} ${ey - 6} L ${ex} ${ey} L ${ex + 4} ${ey - 6}`;
        group.appendChild(svgElement('path', { d: arrow }));
        const width = edge.label.length * 6.1 + 12;
        group.appendChild(svgElement('rect', { x: labelX - width / 2, y: labelY - 10, width, height: 16, fill: '#05080c', stroke: 'none' }));
        group.appendChild(svgElement('text', { x: labelX, y: labelY + 2, fill: color, stroke: 'none', 'text-anchor': 'middle', 'font-family': 'monospace', 'font-size': 10, 'data-tf-route-label': `${edge.from}-${edge.to}` }, edge.label));
        svg.appendChild(group);
      });
    }
    function paint(focusSelector, navigate) {
      if (disposed) return;
      element.innerHTML = content(state);
      schedule();
      if (focusSelector) element.querySelector(focusSelector)?.focus({ preventScroll: true });
      if (navigate) element.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    function select(id, focusSelector = '.tf-source') {
      if (!byId.has(id)) return;
      state = { node: id, stage: null, excerpt: 0 }; paint(focusSelector, true);
    }
    function onClick(event) {
      const node = event.target.closest('[data-tf-node],[data-tf-select]');
      if (node) { select(Number(node.dataset.tfNode || node.dataset.tfSelect)); return; }
      const stage = event.target.closest('[data-tf-stage-filter]');
      if (stage) { const id = stage.dataset.tfStageFilter; state = { node: null, stage: state.stage === id ? null : id, excerpt: 0 }; paint(`[data-tf-stage-filter="${id}"]`, false); return; }
      if (event.target.closest('[data-tf-action="overview"]')) { state = { node: null, stage: null, excerpt: 0 }; paint('.tf-status', false); }
    }
    function onChange(event) {
      if (event.target.matches('[data-tf-component]')) select(Number(event.target.value), '[data-tf-component]');
      else if (event.target.matches('[data-tf-excerpt]')) {
        const index = Number(event.target.value);
        if (Number.isInteger(index) && byId.get(state.node)?.excerpts[index]) { state.excerpt = index; paint('[data-tf-excerpt]', false); }
      }
    }
    function onKey(event) {
      if (event.target.closest('select,input,textarea,a')) return;
      if (event.key === '0' || (event.key === 'Escape' && (state.node || state.stage))) {
        event.preventDefault(); event.stopPropagation(); state = { node: null, stage: null, excerpt: 0 }; paint('.tf-status', false);
      } else if (/^[1-9]$/.test(event.key)) { event.preventDefault(); select(Number(event.key)); }
    }
    element.addEventListener('click', onClick); element.addEventListener('change', onChange); element.addEventListener('keydown', onKey);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (observer) observer.observe(element);
    window.addEventListener('resize', schedule, { passive: true });
    if (document.fonts) document.fonts.ready.then(schedule);
    schedule();
    return { disconnect() { disposed = true; cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', schedule); element.removeEventListener('click', onClick); element.removeEventListener('change', onChange); element.removeEventListener('keydown', onKey); } };
  }
  root.PageGuideTransformers = { render, mount };
})(window);

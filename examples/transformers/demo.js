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
  const supportingLinks = new Set(['9-10', '10-8', '4-7', '7-4', '11-10']);
  const visibleEdges = state => state.allConnections ? data.edges : data.edges.filter(edge => !supportingLinks.has(`${edge.from}-${edge.to}`));
  const initialState = () => ({ node: null, stage: null, excerpt: 0, view: 'flow', allConnections: false });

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
  function flowMarkup() {
    const card = id => nodeMarkup(byId.get(id), null);
    const arrow = label => `<div class="tf-flow-arrow"><svg data-tf-main-arrow aria-hidden="true" viewBox="0 0 24 34"><path d="M12 2V29m-5-5 5 5 5-5"/></svg><span>${label}</span></div>`;
    return `<section class="tf-reading-guide" aria-label="Read from prompt input to generated text output"><p class="tf-reading-intro"><strong>Start at the top. Follow one request down to the answer.</strong> The four arrows show the main data flow. Click a source number in [brackets] to read the code.</p><ol class="tf-flow-list"><li><section class="tf-flow-step tf-flow-start"><span class="tf-flow-kind">START · INPUT</span><h4>Your text prompt</h4><code class="tf-example-text">“Explain how rain forms.”</code></section>${arrow('prompt text')}</li><li><section class="tf-flow-step"><span class="tf-flow-kind">TOKENIZE</span><h4>Encode the prompt</h4><div class="tf-flow-content">${card(5)}<p>The tokenizer converts the text into numeric token IDs that the model can read.</p></div></section>${arrow('token IDs')}</li><li><section class="tf-flow-step"><span class="tf-flow-kind">MODEL</span><h4>Generate new tokens</h4><div class="tf-flow-content">${card(8)}<p>The generation loop calls the model, reads its scores, and picks the next token. <span class="tf-repeat">Repeats until a stopping condition.</span></p></div><button type="button" class="tf-inline-source" data-tf-select="6">Where is generate() called? Request generation [6] ↗</button><details class="tf-flow-details tf-internals"><summary>Inside the model <span>optional detail</span></summary><div class="tf-inner-model">${card(10)}<span class="tf-inner-arrow" aria-label="runs backbone">→</span>${card(9)}</div><p>The task head runs the Llama backbone, then turns its hidden states into vocabulary scores. Those scores go back to the generation loop; return arrows are omitted here to keep the main path clear.</p></details></section>${arrow('generated token IDs')}</li><li><section class="tf-flow-step"><span class="tf-flow-kind">DETOKENIZE</span><h4>Decode the result</h4><div class="tf-flow-content">${card(7)}<p>The tokenizer converts generated IDs back into readable text. This is text decoding, not a second model.</p></div></section>${arrow('readable text')}</li><li><section class="tf-flow-step tf-flow-end"><span class="tf-flow-kind">END · OUTPUT</span><h4>Generated text</h4><code class="tf-example-text">[the model’s answer]</code><p class="tf-illustrative">Illustrative output · no model is run.</p></section></li></ol><div class="tf-optional-sections"><details class="tf-flow-details tf-setup"><summary>Loading &amp; orchestration <span>outside the main flow</span></summary><p>Before inference, the pipeline selects and loads a model. Its lifecycle then orchestrates preprocessing, generation, and postprocessing.</p><div class="tf-setup-cards">${[1, 2, 3, 4].map(card).join('')}</div></details><details class="tf-flow-details tf-training"><summary>Training <span>a separate workflow</span></summary><p>Trainer calls the supplied model to compute loss and update parameters. Training is not a required step when generating text from a loaded model.</p>${card(11)}</details></div></section>`;
  }
  function content(state) {
    const selected = byId.get(state.node), selectedStage = selected && stageFor(selected.id);
    const mapView = state.view === 'map';
    const edges = visibleEdges(state);
    const linkCount = edges.filter(edge => !state.stage || (stageFor(edge.from).id === state.stage && stageFor(edge.to).id === state.stage)).length;
    const visible = data.stages.filter(stage => selected ? stage.id === selectedStage.id : !state.stage || stage.id === state.stage);
    const stages = visible.map(stage => {
      const ids = selected ? [selected.id] : stage.nodes;
      return `<section class="tf-stage" data-tf-stage="${stage.id}"><h4 class="tf-stage-title">${stage.number} · ${escape(stage.label.toUpperCase())}</h4><div class="tf-cards">${ids.map(id => nodeMarkup(byId.get(id), state.node)).join('')}</div></section>`;
    }).join('');
    const tabs = data.stages.map(stage => `<button type="button" class="tf-stage-tab" data-tf-stage-filter="${stage.id}" style="--tf-color:${stage.color}" aria-pressed="${stage.id === (selectedStage ? selectedStage.id : state.stage)}">${stage.number} ${escape(stage.label)}</button>`).join('');
    const connections = selected ? related(selected.id) : edges.filter(edge => stageFor(edge.from).id !== stageFor(edge.to).id);
    const viewButtons = `<div class="tf-view-tabs" role="group" aria-label="Diagram detail"><button type="button" data-tf-view="flow" aria-pressed="${!mapView}">Input → output</button><button type="button" data-tf-view="map" aria-pressed="${mapView}">All components</button></div>`;
    const back = selected || state.stage ? `<button type="button" class="tf-overview" data-tf-action="overview">← ${mapView ? 'All components' : 'Back to main flow'}</button>` : '';
    const meta = selected ? `SOURCE EVIDENCE · ${data.tag}` : mapView ? `COMPONENT MAP · ${data.nodes.length} source-linked components · ${linkCount} visible links · ${data.tag}` : `MAIN FLOW · 4 connections · ${data.nodes.length} source-linked components · ${data.tag}`;
    const status = selected ? `COMPONENT [${selected.id}] · ${escape(selected.label)} · source code below` : mapView ? 'Main handoffs only. Enable all relationships to include supporting calls and return values.' : 'PROMPT → ENCODE → GENERATE → DECODE → TEXT';
    const mapControls = mapView && !selected ? `<div class="tf-map-controls"><div class="tf-stage-tabs" role="group" aria-label="Architecture stages">${tabs}</div><label class="tf-link-toggle"><input type="checkbox" data-tf-all-connections${state.allConnections ? ' checked' : ''}> Show all ${data.edges.length} relationships</label></div>` : '';
    const diagram = mapView || selected ? `<div class="tf-scroll"><div class="tf-canvas${selected ? ' tf-detail' : !state.allConnections ? ' tf-main-links' : ''}">${stages}<svg class="tf-wires" aria-hidden="true"></svg></div></div><div class="tf-connections"><span class="tf-section-label">${selected ? 'Direct connections' : 'Stage handoffs'}</span><div class="tf-connection-list">${connections.map(edge => connectionMarkup(edge, state.node)).join('')}</div></div>` : flowMarkup();
    return `<div class="tf-heading"><h3>TRANSFORMERS · FROM A PROMPT TO GENERATED TEXT</h3><div class="tf-meta">${meta}</div><div class="tf-status" role="status" tabindex="-1">${status}</div></div><div class="tf-toolbar">${viewButtons}${back}</div>${mapControls}${diagram}${selected ? sourceMarkup(selected, state.excerpt) : ''}<div class="tf-footer"><p>Llama decoder-only example, not the original encoder–decoder Transformer.</p><details class="tf-scope-details"><summary>About this source-backed example</summary><p>${escape(data.scope)}</p></details>${mapView ? '<p>Each visible handoff has its own lane and port. A gap at a crossing means the lines are not joined.</p>' : '<p>Loading, model internals, and training are expandable details; they do not add arrows to the main input-to-output path.</p>'}<p>Select a [source number] for code · 0 or Esc returns to this view’s overview${mapView ? ' · Pan the component map horizontally on small screens' : ''}.</p><p>Unmodified excerpts: <a href="https://github.com/${data.repository}/tree/${data.revision}" target="_blank" rel="noopener noreferrer">Hugging Face Transformers ${data.tag} · ${data.revision.slice(0, 12)} ↗</a> · <a href="examples/transformers/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0</a>. Line numbers refer to this pinned version. No inference or training is executed here.</p></div>`;
  }
  function render() {
    return '<p class="answer"><span class="q">explain ▸</span> <b>Prompt in. Generated text out.</b> Follow the four main arrows, then expand the internals or click a source number when you want the code.</p><div class="tf-demo" role="region" aria-label="Transformers architecture and source evidence">' + content(initialState()) + '</div>';
  }
  function mount(host) {
    const element = host.querySelector('.tf-demo');
    let state = initialState(), frame = 0, disposed = false;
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
      if (!canvas || !svg) return;
      const bounds = canvas.getBoundingClientRect();
      svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
      if (state.node || !bounds.width) return;
      // Plan independent ports and lanes first. Different relationships never
      // share a bus, even when they connect the same pair of components.
      const plans = visibleEdges(state).flatMap(edge => {
        const from = canvas.querySelector(`[data-tf-node="${edge.from}"]`), to = canvas.querySelector(`[data-tf-node="${edge.to}"]`);
        if (!from || !to) return [];
        function box(element) {
          const rectangle = element.getBoundingClientRect();
          return { left: rectangle.left - bounds.left, right: rectangle.right - bounds.left,
            top: rectangle.top - bounds.top, bottom: rectangle.bottom - bounds.top,
            x: rectangle.left - bounds.left + rectangle.width / 2,
            y: rectangle.top - bounds.top + rectangle.height / 2 };
        }
        const first = stageFor(edge.from), last = stageFor(edge.to);
        const a = box(from), b = box(to), firstStage = box(from.closest('.tf-stage')), lastStage = box(to.closest('.tf-stage'));
        const adjacent = data.stages.indexOf(last) === data.stages.indexOf(first) + 1;
        const sameColumn = Math.abs(a.x - b.x) < 2;
        let kind;
        if (first.id === last.id) kind = b.left > a.left ? 'forward' : 'model-return';
        else if (first.id === 'training') kind = 'training';
        else if (adjacent && sameColumn && first.id === 'model') kind = 'output-handoff';
        else if (adjacent) kind = sameColumn ? 'adjacent-column' : 'adjacent-wide';
        else kind = b.top > a.top ? 'long-down' : 'long-up';
        return [{ edge, a, b, firstStage, lastStage, kind }];
      });
      const incoming = new Map();
      plans.filter(plan => !['forward', 'model-return'].includes(plan.kind)).forEach(plan => {
        if (!incoming.has(plan.edge.to)) incoming.set(plan.edge.to, []);
        incoming.get(plan.edge.to).push(plan);
      });
      incoming.forEach(list => list.sort((a, b) => {
        const priority = plan => ['output-handoff', 'long-up'].includes(plan.kind) ? 0 : 1;
        return priority(a) - priority(b) || a.edge.from - b.edge.from;
      }));
      let returnLane = 0;
      plans.forEach(plan => {
        const { a, b, firstStage, lastStage, kind, edge } = plan;
        const arrivals = incoming.get(edge.to) || [];
        // Top ports are near the card's right edge, clear of its stage heading.
        const inlet = b.right - 24 - (arrivals.length - 1 - arrivals.indexOf(plan)) * 24;
        let points, direction = 'down';
        if (kind === 'forward') {
          points = [[a.right + 3, a.y], [b.left - 5, b.y]]; direction = 'right';
        } else if (kind === 'model-return') {
          const lane = Math.max(a.bottom, b.bottom) + 22 + returnLane++ * 26;
          points = [[a.x - 14, a.bottom + 3], [a.x - 14, lane], [b.x + 14, lane], [b.x + 14, b.bottom + 3]];
          direction = 'up';
        } else if (kind === 'adjacent-column') {
          const departure = firstStage.bottom + 26, arrival = lastStage.top - 46, elbow = a.x + 180;
          points = [[a.x, a.bottom + 3], [a.x, departure], [elbow, departure], [elbow, arrival], [inlet, arrival], [inlet, b.top - 4]];
        } else if (kind === 'adjacent-wide') {
          const lane = firstStage.bottom + 26;
          points = [[a.x, a.bottom + 3], [a.x, lane], [inlet, lane], [inlet, b.top - 4]];
        } else if (kind === 'output-handoff') {
          const corridor = 52, arrival = lastStage.top - 20;
          points = [[a.left - 3, a.y], [corridor, a.y], [corridor, arrival], [inlet, arrival], [inlet, b.top - 4]];
        } else if (kind === 'long-down') {
          const corridor = 12, departure = firstStage.bottom + 54, arrival = lastStage.top - 46;
          points = [[a.x - 14, a.bottom + 3], [a.x - 14, departure], [corridor, departure], [corridor, arrival], [inlet, arrival], [inlet, b.top - 4]];
        } else if (kind === 'long-up') {
          const corridor = 32, arrival = lastStage.top - 20;
          points = [[a.left - 3, a.y], [corridor, a.y], [corridor, arrival], [inlet, arrival], [inlet, b.top - 4]];
        } else {
          const corridor = bounds.width - 10, arrival = lastStage.top - 24;
          points = [[a.right + 3, a.y], [corridor, a.y], [corridor, arrival], [inlet, arrival], [inlet, b.top - 4]];
        }
        plan.points = points.map(point => point.map(value => Math.round(value * 10) / 10));
        plan.direction = direction;
        plan.segments = plan.points.slice(1).map((point, index) => [plan.points[index], point]);
        const horizontal = plan.segments.filter(([start, end]) => start[1] === end[1]);
        const labelSegment = horizontal.reduce((longest, segment) => Math.abs(segment[1][0] - segment[0][0]) > Math.abs(longest[1][0] - longest[0][0]) ? segment : longest);
        plan.labelX = (labelSegment[0][0] + labelSegment[1][0]) / 2;
        plan.labelY = labelSegment[0][1] - 10;
      });
      function pathWithCrossingGaps(plan) {
        let route = `M ${plan.points[0].join(' ')}`, gaps = 0;
        plan.segments.forEach(([start, end]) => {
          if (start[1] !== end[1]) { route += ` V ${end[1]}`; return; }
          const low = Math.min(start[0], end[0]), high = Math.max(start[0], end[0]);
          const cuts = [];
          plans.forEach(other => {
            if (other === plan) return;
            other.segments.forEach(([v1, v2]) => {
              const x = v1[0], y = start[1];
              if (v1[0] === v2[0] && x > low + 6 && x < high - 6 && y > Math.min(v1[1], v2[1]) + 6 && y < Math.max(v1[1], v2[1]) - 6) cuts.push([x - 4, x + 4]);
            });
          });
          cuts.sort((a, b) => a[0] - b[0]);
          const merged = [];
          cuts.forEach(cut => {
            const previous = merged[merged.length - 1];
            if (previous && cut[0] <= previous[1]) previous[1] = Math.max(previous[1], cut[1]);
            else merged.push(cut.slice());
          });
          const forward = end[0] > start[0];
          if (!forward) merged.reverse();
          merged.forEach(([left, right]) => {
            route += ` H ${forward ? left : right} M ${forward ? right : left} ${start[1]}`; gaps++;
          });
          route += ` H ${end[0]}`;
        });
        return { route, gaps };
      }
      plans.forEach(plan => {
        const { edge, points, labelX, labelY, direction } = plan;
        const [sx, sy] = points[0], [ex, ey] = points[points.length - 1];
        const { route, gaps } = pathWithCrossingGaps(plan);
        const color = byId.get(edge.from).color;
        const group = svgElement('g', { stroke: color, 'stroke-width': 1.2, opacity: .9 });
        group.appendChild(svgElement('path', { d: route, 'stroke-dasharray': '3 3', 'data-tf-route': `${edge.from}-${edge.to}`,
          'data-tf-points': JSON.stringify(points), 'data-tf-routing': plan.kind, 'data-tf-crossing-gaps': gaps }));
        group.appendChild(svgElement('rect', { x: sx - 2, y: sy - 2, width: 4, height: 4, fill: color, stroke: 'none' }));
        const arrow = direction === 'right' ? `M ${ex - 6} ${ey - 4} L ${ex} ${ey} L ${ex - 6} ${ey + 4}` : direction === 'up' ? `M ${ex - 4} ${ey + 6} L ${ex} ${ey} L ${ex + 4} ${ey + 6}` : `M ${ex - 4} ${ey - 6} L ${ex} ${ey} L ${ex + 4} ${ey - 6}`;
        group.appendChild(svgElement('path', { d: arrow }));
        const width = edge.label.length * 6 + 12;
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
      state = { ...state, node: id, stage: null, excerpt: 0 }; paint(focusSelector, true);
    }
    function onClick(event) {
      const view = event.target.closest('[data-tf-view]');
      if (view) { const mode = view.dataset.tfView; state = { ...state, view: mode, node: null, stage: null, excerpt: 0 }; paint(`[data-tf-view="${mode}"]`, false); return; }
      const node = event.target.closest('[data-tf-node],[data-tf-select]');
      if (node) { select(Number(node.dataset.tfNode || node.dataset.tfSelect)); return; }
      const stage = event.target.closest('[data-tf-stage-filter]');
      if (stage) { const id = stage.dataset.tfStageFilter; state = { ...state, node: null, stage: state.stage === id ? null : id, excerpt: 0 }; paint(`[data-tf-stage-filter="${id}"]`, false); return; }
      if (event.target.closest('[data-tf-action="overview"]')) { state = { ...state, node: null, stage: null, excerpt: 0 }; paint('.tf-status', false); }
    }
    function onChange(event) {
      if (event.target.matches('[data-tf-all-connections]')) { state.allConnections = event.target.checked; paint('[data-tf-all-connections]', false); return; }
      if (event.target.matches('[data-tf-component]')) select(Number(event.target.value), '[data-tf-component]');
      else if (event.target.matches('[data-tf-excerpt]')) {
        const index = Number(event.target.value);
        if (Number.isInteger(index) && byId.get(state.node)?.excerpts[index]) { state.excerpt = index; paint('[data-tf-excerpt]', false); }
      }
    }
    function onKey(event) {
      if (event.target.closest('select,input,textarea,a')) return;
      if (event.key === '0' || (event.key === 'Escape' && (state.node || state.stage))) {
        event.preventDefault(); event.stopPropagation(); state = { ...state, node: null, stage: null, excerpt: 0 }; paint('.tf-status', false);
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

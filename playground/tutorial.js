/* Tutorial shell. All terminal interactions are local scripted simulations. */
(() => {
  'use strict';
  const order = ['c3', 'c2', 'c1'];
  const lessons = {
    c3: {
      slug: 'greeting', repo: 'hello-playground', title: 'Understand and verify a change',
      description: 'Find where a greeting is created, request a small change, and compare the evidence before accepting it.',
      question: 'Why does the new greeting keep Sam’s name?',
      help: 'Run both suggested prompts, open their source citations, then inspect the before-and-after snapshots. The check unlocks after you inspect the snapshots.',
      required: 2,
      choices: ['The empty-name check replaces only a blank name with “friend”. Sam’s name is left unchanged.', 'Every request now replaces the name with “friend”.', 'The change only updates the guide page; the greeting function is unchanged.'],
      correct: 0,
      success: 'Exactly. The new if not name branch only assigns “friend” for an empty name. The snapshots show the blank greeting changing from “Hello, !” to “Hello, friend!”. Sam skips the new branch.',
      retry: 'Inspect app.py lines 7–9 and the saved snapshots. Which value does if not name actually replace?'
    },
    c2: {
      slug: 'shipping', repo: 'checkout-trace', title: 'Find a logic bug',
      description: 'A $55 order gets $10 off. Shipping should be $5 below $50 after the discount. Trace why the code gives it free shipping.',
      question: 'Why does a $55 order incorrectly receive free shipping?',
      help: 'Run the suggested review prompt and open a source citation. Compare the discounted amount with the amount passed to shipping_fee().',
      required: 0,
      choices: ['The free-shipping threshold should be $55 instead of $50.', 'The code passes the original $55 subtotal instead of the discounted $45, returning $0 shipping instead of $5.', 'The discount should be added to the subtotal rather than subtracted.'],
      correct: 1,
      success: 'Right. The discounted subtotal is $45, but line 17 passes the original $55 to shipping_fee(). Use discounted instead of subtotal to follow the policy.',
      retry: 'Compare checkout.py lines 16 and 17. The discount is computed correctly, but which amount reaches shipping_fee()?'
    },
    c1: {
      slug: 'simplify', repo: 'shirt-checkout', title: 'Spot unnecessary code',
      description: 'Review a tiny order calculator. Find a branch you can remove without changing what the function returns. Leave the file unchanged.',
      question: 'Which code can be removed without changing order_total’s behavior?',
      help: 'Run the suggested review prompt and open a citation. Follow both return paths before choosing your answer.',
      required: 0,
      choices: ['Remove the total calculation; the return statement calculates it automatically.', 'Remove the final return total and keep only the quantity == 1 branch.', 'Remove the quantity == 1 branch and keep one return total. Both paths already return the same value.'],
      correct: 2,
      success: 'Exactly. Lines 13–14 and line 15 return the same total. Removing the conditional branch keeps the behavior for both one shirt and multiple shirts.',
      retry: 'Inspect order.py lines 13–15. Does the value of total change between the two return statements?'
    }
  };
  const state = Object.fromEntries(order.map(id => [id, { progress: -1, complete: false, answer: null }]));
  const terminal = document.getElementById('tutorial-terminal');
  const options = document.getElementById('answer-options');
  const feedback = document.getElementById('answer-feedback');
  const next = document.getElementById('next-lesson');
  const mission = document.getElementById('lesson-mission');
  let active = order.find(id => lessons[id].slug === location.hash.slice(1)) || 'c3';
  const unlocked = () => state[active].progress >= lessons[active].required;
  function syncProgress() {
    const lesson = lessons[active], current = state[active];
    options.disabled = !unlocked();
    const totalSteps = active === 'c3' ? 3 : 1;
    const step = active === 'c3' ? Math.max(1, Math.min(totalSteps, current.progress + 2)) : 1;
    document.getElementById('scenario-step').textContent = `STEP ${step} OF ${totalSteps}`;
    document.getElementById('question-status').textContent = current.complete ? '✓ Lesson completed' : unlocked() ? 'Ready — check your understanding' : 'Inspect the evidence to unlock';
    document.getElementById('completion-count').textContent = `${order.filter(id => state[id].complete).length} / 3 completed`;
    document.querySelectorAll('[data-lesson]').forEach(button => {
      const done = state[button.dataset.lesson].complete;
      button.classList.toggle('complete', done);
      button.querySelector('.lesson-check').textContent = done ? '✓' : '○';
      button.querySelector('.lesson-check').setAttribute('aria-label', done ? 'Completed' : 'Not completed');
    });
    next.disabled = !current.complete;
    next.textContent = active === 'c1' ? 'Finish tutorial →' : 'Next lesson →';
    if (current.complete) mission.textContent = 'Lesson checked. Keep exploring the terminal, restart with Reset, or move to the next exercise.';
    else if (active === 'c3' && current.progress === 0) mission.textContent = 'Now request the blank-name change using the next suggested prompt. Open its source citation to inspect what changed.';
    else if (active === 'c3' && current.progress === 1) mission.textContent = 'Open [W Snapshots] in the evidence workspace and compare the unnamed visit before and after the change.';
    else if (unlocked()) mission.textContent = 'You’ve inspected the evidence. Answer the question below, or use the terminal to explore further.';
    else mission.innerHTML = 'Start with <code>claude</code> or <code>codex</code>. Select the suggested prompt, then press Enter. Use Hint or Show me if you get stuck.';
  }
  function renderFeedback() {
    const { answer } = state[active], lesson = lessons[active];
    feedback.hidden = answer === null;
    if (answer === null) return;
    const correct = answer === lesson.correct;
    feedback.classList.toggle('success', correct);
    feedback.textContent = correct ? lesson.success : lesson.retry;
    options.querySelectorAll('button').forEach((button, index) => {
      button.classList.toggle('correct', index === answer && correct);
      button.classList.toggle('incorrect', index === answer && !correct);
      button.setAttribute('aria-pressed', String(index === answer));
    });
  }
  function selectLesson(id, send = true) {
    if (!lessons[id]) return;
    active = id;
    const lesson = lessons[id];
    history.replaceState(null, '', `#${lesson.slug}`);
    document.querySelectorAll('[data-lesson]').forEach(button => {
      if (button.dataset.lesson === id) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    document.getElementById('lesson-count').textContent = `Lesson ${order.indexOf(id) + 1} of 3 · ${lesson.repo}`;
    document.getElementById('lesson-title').textContent = lesson.title;
    document.getElementById('scenario-number').textContent = `Scenario ${order.indexOf(id) + 1} of 3`;
    document.getElementById('scenario-repo').textContent = lesson.repo;
    document.getElementById('lesson-description').textContent = lesson.description;
    document.getElementById('question-title').textContent = lesson.question;
    document.getElementById('question-help').textContent = lesson.help;
    options.replaceChildren();
    const legend = document.createElement('legend'); legend.className = 'sr-only'; legend.textContent = 'Choose an answer'; options.appendChild(legend);
    lesson.choices.forEach((choice, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'answer'; button.setAttribute('aria-pressed', 'false');
      const key = document.createElement('span'); key.className = 'answer-key'; key.textContent = String.fromCharCode(65 + index);
      const label = document.createElement('span'); label.textContent = choice; button.append(key, label);
      button.addEventListener('click', () => {
        if (!unlocked()) return;
        state[active].answer = index;
        state[active].complete = index === lessons[active].correct;
        if (!state[active].complete) document.getElementById('finished').hidden = true;
        renderFeedback(); syncProgress();
      }); options.appendChild(button);
    });
    renderFeedback(); syncProgress();
    if (send) terminal.contentWindow.postMessage({ type: 'pageguide:select-task', task: id }, location.origin);
  }
  document.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => selectLesson(button.dataset.lesson)));
  window.addEventListener('hashchange', () => {
    const id = order.find(key => lessons[key].slug === location.hash.slice(1));
    if (id && id !== active) selectLesson(id);
  });
  terminal.addEventListener('load', () => terminal.contentWindow.postMessage({ type: 'pageguide:select-task', task: active }, location.origin));
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== terminal.contentWindow || !event.data || !lessons[event.data.task]) return;
    const { type, task, step } = event.data;
    if (type === 'pageguide:progress' && Number.isInteger(step) && step >= 0 && step <= 2) {
      state[task].progress = Math.max(state[task].progress, step); syncProgress();
    } else if (type === 'pageguide:reset') {
      state[task] = { progress: -1, complete: false, answer: null };
      if (task === active) selectLesson(task, false);
      document.getElementById('finished').hidden = true;
    } else if (type === 'pageguide:show-understanding' && task === active) {
      document.getElementById('knowledge').scrollIntoView({ block: 'start', behavior: 'auto' });
      if (unlocked()) options.querySelector('button').focus({ preventScroll: true });
    }
  });
  next.addEventListener('click', () => {
    if (!state[active].complete) return;
    const index = order.indexOf(active);
    if (index < order.length - 1) {
      selectLesson(order[index + 1]); document.querySelector('.tutorial').scrollIntoView({ block: 'start', behavior: 'auto' });
      document.querySelector(`[data-lesson="${active}"]`).focus({ preventScroll: true });
    } else {
      const missing = order.find(id => !state[id].complete);
      if (missing) { selectLesson(missing); document.querySelector('.tutorial').scrollIntoView({ block: 'start', behavior: 'auto' }); return; }
      document.getElementById('finished').hidden = false;
      document.getElementById('finished').scrollIntoView({ block: 'center', behavior: 'auto' });
      document.querySelector('#finished a').focus({ preventScroll: true });
    }
  });
  selectLesson(active, false);
})();

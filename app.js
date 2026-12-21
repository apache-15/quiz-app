(() => {
  const $ = id => document.getElementById(id);
  const screens = ['start', 'quiz', 'qa', 'result'];
  const show = n => screens.forEach(s => $('screen-' + s).classList.toggle('hidden', s !== n));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, '').replace(/[.;,]+$/, '');
  const BEST = 'quiz-best';

  let list = [], idx = 0, selected = new Set(), confirmed = false, wrongs = [], correctCount = 0;

  $('total').textContent = QUESTIONS.length;
  const showBest = () => { const b = localStorage.getItem(BEST); $('best').textContent = b ? 'Лучший результат: ' + b : ''; };
  showBest();

  function fillImgs(box, list) {
    box.innerHTML = '';
    if (!$('opt-images').checked) return;
    list.forEach(src => {
      const im = new Image(); im.src = src; im.loading = 'lazy'; im.alt = 'Скриншот вопроса';
      im.onclick = () => { $('lightbox').firstElementChild.src = src; $('lightbox').classList.remove('hidden'); };
      box.appendChild(im);
    });
  }

  // ---------- раздел «Вопрос — ответ» ----------
  let qaList = [], qi = 0;
  function startQA() {
    qaList = $('opt-shuffle').checked ? shuffle(QA) : QA.slice();
    qi = 0; show('qa'); renderQA();
  }
  function renderQA() {
    const q = qaList[qi];
    $('qa-counter').textContent = (qi + 1) + ' / ' + qaList.length;
    $('qa-bar').style.width = (qi / qaList.length * 100) + '%';
    $('qa-text').textContent = q.q;
    fillImgs($('qa-imgs'), q.img);
    $('qa-answer').textContent = q.a;
    $('qa-answer').classList.add('hidden');
    $('qa-show').classList.remove('hidden'); $('qa-next').classList.add('hidden');
    $('qa-prev').disabled = qi === 0;
    $('qa-next').textContent = qi === qaList.length - 1 ? 'Завершить' : 'Далее';
    window.scrollTo(0, 0);
  }
  $('qa-total').textContent = QA.length;
  $('btn-qa').onclick = startQA;
  $('qa-show').onclick = () => {
    $('qa-answer').classList.remove('hidden');
    $('qa-show').classList.add('hidden'); $('qa-next').classList.remove('hidden');
    $('qa-answer').scrollIntoView({ block: 'nearest' });
  };
  $('qa-next').onclick = () => { if (qi < qaList.length - 1) { qi++; renderQA(); } else { show('start'); showBest(); } };
  $('qa-prev').onclick = () => { if (qi > 0) { qi--; renderQA(); } };
  $('qa-exit').onclick = () => { show('start'); showBest(); };

  function start(questions) {
    list = $('opt-shuffle').checked ? shuffle(questions) : questions.slice();
    idx = 0; wrongs = []; correctCount = 0;
    show('quiz'); render();
  }

  function render() {
    const q = list[idx];
    selected = new Set(); confirmed = false;
    $('counter').textContent = (idx + 1) + ' / ' + list.length;
    $('bar').style.width = (idx / list.length * 100) + '%';
    $('q-text').textContent = q.q;
    fillImgs($('q-imgs'), q.img);
    const isInput = q.type === 'input';
    $('q-input').classList.toggle('hidden', !isInput);
    $('q-input').value = ''; $('q-input').readOnly = false; $('q-input').className = 'text-input' + (isInput ? '' : ' hidden');
    $('q-hint').textContent = isInput ? 'Введите ответ' : 'Выберите один или несколько ответов';
    const box = $('options'); box.innerHTML = '';
    if (!isInput) q.opts.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.dataset.i = i;
      b.innerHTML = '<span class="box"></span><span></span>';
      b.lastChild.textContent = t;
      b.onclick = () => {
        if (confirmed) return;
        selected.has(i) ? selected.delete(i) : selected.add(i);
        b.classList.toggle('selected', selected.has(i));
        $('btn-confirm').disabled = !selected.size;
      };
      box.appendChild(b);
    });
    $('verdict').classList.add('hidden');
    $('btn-confirm').classList.remove('hidden'); $('btn-confirm').disabled = true;
    $('btn-next').classList.add('hidden');
    $('btn-next').textContent = idx === list.length - 1 ? 'Завершить' : 'Далее';
    window.scrollTo(0, 0);
  }

  $('q-input').addEventListener('input', e => { if (!confirmed) $('btn-confirm').disabled = !e.target.value.trim(); });

  function confirmAnswer() {
    const q = list[idx]; confirmed = true; let ok;
    if (q.type === 'input') {
      ok = norm($('q-input').value) === norm(q.text);
      $('q-input').classList.add(ok ? 'correct' : 'wrong'); $('q-input').disabled = false; $('q-input').readOnly = true;
      $('verdict').textContent = ok ? 'Верно!' : 'Неверно. Правильный ответ: ' + q.text;
    } else {
      const right = new Set(q.ans);
      ok = selected.size === right.size && [...selected].every(i => right.has(i));
      document.querySelectorAll('.opt').forEach(b => {
        const i = +b.dataset.i, sel = selected.has(i), cor = right.has(i);
        b.classList.add('locked');
        if (sel && cor) b.classList.add('correct');
        else if (sel && !cor) b.classList.add('wrong');
        else if (!sel && cor) b.classList.add('missed');
        b.classList.remove('selected');
      });
      $('verdict').textContent = ok ? 'Верно!' : 'Неверно. Зелёной рамкой отмечены пропущенные правильные ответы.';
    }
    $('verdict').className = 'verdict ' + (ok ? 'good' : 'fail');
    if (ok) correctCount++; else wrongs.push(q);
    $('btn-confirm').classList.add('hidden'); $('btn-next').classList.remove('hidden');
    $('btn-next').scrollIntoView({ block: 'nearest' });
  }

  function next() {
    if (idx < list.length - 1) { idx++; render(); } else finish();
  }

  function finish() {
    const n = list.length, pct = Math.round(correctCount / n * 100);
    $('score-num').textContent = correctCount + ' из ' + n;
    $('score-pct').textContent = pct + '%';
    if (list.length === QUESTIONS.length) {
      const prev = parseInt(localStorage.getItem(BEST)) || 0;
      if (pct > prev) localStorage.setItem(BEST, pct + '%');
      showBest();
    }
    const m = $('mistakes'); m.innerHTML = '';
    if (wrongs.length) {
      m.innerHTML = '<h3>Ошибки (' + wrongs.length + ')</h3><ol></ol>';
      wrongs.forEach(q => {
        const li = document.createElement('li');
        const right = q.type === 'input' ? q.text : q.ans.map(i => q.opts[i]).join('; ');
        li.innerHTML = '<b></b><br><span class="muted"></span>';
        li.firstChild.textContent = q.q;
        li.lastChild.textContent = 'Правильно: ' + right;
        m.lastChild.appendChild(li);
      });
    }
    $('btn-retry-wrong').classList.toggle('hidden', !wrongs.length);
    $('bar').style.width = '100%';
    show('result');
    window.scrollTo(0, 0);
  }

  $('btn-start').onclick = () => start(QUESTIONS);
  $('btn-confirm').onclick = confirmAnswer;
  $('btn-next').onclick = next;
  $('btn-exit').onclick = () => { if (confirm('Выйти из теста? Прогресс будет потерян.')) { show('start'); showBest(); } };
  $('btn-again').onclick = () => start(QUESTIONS);
  $('btn-retry-wrong').onclick = () => start(wrongs.slice());
  $('lightbox').onclick = () => $('lightbox').classList.add('hidden');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $('lightbox').classList.add('hidden');
    if (e.key === 'Enter' && !$('screen-qa').classList.contains('hidden')) {
      const s = $('qa-show'); (s.classList.contains('hidden') ? $('qa-next') : s).click(); return;
    }
    if (e.key === 'Enter' && !$('screen-quiz').classList.contains('hidden')) {
      if (!$('btn-confirm').classList.contains('hidden')) { if (!$('btn-confirm').disabled) confirmAnswer(); }
      else next();
    }
  });
})();

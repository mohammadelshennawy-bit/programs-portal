/* صفحة المجيب.
   SurveyApp.open(عنصر، {api, src, code, program, form, nav}) تعرض ما سمح به المدير ثم تفتح الاستبانة. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = root.SURVEY;
  const SRC = document.currentScript && document.currentScript.src, IMG = root.SURVEY_IMG || { usc: new URL('img/usc.webp', SRC).href, esri: new URL('img/esri.webp', SRC).href };
  const HEAD = '<header class="lg"><img src="' + IMG.usc + '" alt="شعار جامعة مدينة السادات" width="84" height="80"><p><b>معهد الدراسات والبحوث البيئية</b>جامعة مدينة السادات</p><img src="' + IMG.esri + '" alt="شعار معهد الدراسات والبحوث البيئية" width="80" height="80"></header>';
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const keep = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // بيانات التواصل يسجلها مدير الصفحة لكل برنامج
  const contact = c => { c = c || {}; const L = [c.name && esc(c.name), c.email && '<a href="mailto:' + esc(c.email) + '"><bdi dir="ltr">' + esc(c.email) + '</bdi></a>', c.phone && '<a href="tel:' + esc(c.phone.replace(/[^\d+]/g, '')) + '"><bdi dir="ltr">' + esc(c.phone) + '</bdi></a>'].filter(Boolean); return L.length ? '<br>للاستفسار: ' + L.join(' · ') : ''; };
  let turn = 0; // رقم الشاشة المفتوحة: يوقف مستمع الشاشة السابقة
  function mount(el, opt) {
    const mine = turn;
    const get = opt.preview ? () => null : load, put = opt.preview ? () => {} : keep, P = opt.def || S.live(S.programs[opt.program]), F = Object.assign({}, P.forms[opt.form]), KEY = 'survey-' + P.key + '-' + F.key + (opt.demo ? '-demo' : ''), DONE = KEY + '-done';
    const st = get(KEY) || { a: {}, step: -1, cid: uuid(), t0: 0 };
    // القناة معروفة من الرابط، فلا داعي للسؤال عنها
    if (opt.src) F.steps = F.steps.map(s => Object.assign({}, s, { q: s.q.filter(q => q.id !== 'src') }));
    const a = st.a; let busy = false, alive = true;
    el.className = 'sv ' + P.key;
    const steps = () => F.steps.filter(s => S.shown(s, a));
    const save = () => put(KEY, st);
    const foot = '<p class="ft">' + esc(S.ORG) + contact(opt.contact) + '</p>';
    const top = () => { if (opt.embedded) el.scrollIntoView({ block: 'start' }); else scrollTo(0, 0); };
    const msg = (t, d, x) => { el.innerHTML = HEAD + '<div class="msg"><h2 tabindex="-1">' + esc(t) + '</h2><p>' + esc(d) + '</p>' + (x || '') + '</div>' + foot; top(); el.querySelector('h2').focus({ preventScroll: true }); };

    function start() {

      el.innerHTML = HEAD + '<div class="band"><small>' + esc(P.name) + '</small><h1>' + esc(F.title) + '</h1>' + (F.plain ? '' : '<small>' + esc(F.who) + '</small>') + '</div>' +
        '<p class="lead">' + esc(F.intro) + '</p>' + (P.card.length ? '<dl>' + P.card.map(c => '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('') + '</dl>' : '') +
        '<p class="fine">' + (F.plain ? '' : 'المشاركة طوعية، ويمكنك التوقف في أي وقت. لا نطلب اسمك ولا رقمك. تُعرض النتائج مجمعة لأغراض دراسة الجدوى. ') + 'الاستبانة ' + F.steps.length + ' صفحات، وتُحفظ إجاباتك على جهازك حتى ترسلها.</p>' +
        '<button class="btn" id="svGo">' + (Object.keys(a).length ? 'أكمل من حيث توقفت' : 'موافق، ابدأ') + '</button>' + foot;
      el.querySelector('#svGo').onclick = () => { if (!st.t0) st.t0 = Date.now(); go(Math.max(0, Math.min(st.last || 0, steps().length - 1))); };
    }
    function go(n, fromPop) {
      st.step = n; if (n >= 0) st.last = n; save();
      if (opt.history && !fromPop) history.pushState({ sv: n }, '');
      n < 0 ? start() : draw(); top();
    }
    const nm = q => 'q_' + q.id;
    const scale = (name, cur, extra) => '<div class="sc">' + [1, 2, 3, 4, 5].map(n => '<label><input type="radio" name="' + name + '" value="' + n + '"' + (String(cur) === String(n) ? ' checked' : '') + ' aria-label="' + n + ' من 5"><span>' + n + '</span></label>').join('') +
      (extra ? '<label class="w"><input type="radio" name="' + name + '" value="x"' + (cur === 'x' ? ' checked' : '') + '><span>' + extra + '</span></label>' : '') + '</div>';
    const ends = l => '<div class="ends"><span>1 = ' + esc(l[0]) + '</span><span>5 = ' + esc(l[1]) + '</span></div>';
    function field(q) {
      const v = a[q.id], leg = q.q ? '<legend>' + esc(q.q) + (q.opt ? ' <small>اختياري</small>' : '') + (q.type === 'many' && !q.amt ? '<small>' + (q.max ? 'اختر حتى ' + q.max : 'يمكنك اختيار أكثر من إجابة') + '</small>' : '') + (q.hint ? '<small>' + esc(q.hint) + '</small>' : '') + '</legend>' : '';
      let b = '';
      if (q.type === 'one' || q.type === 'many') {
        const os = S.opts(q, P), cur = q.type === 'many' ? v || [] : [v];
        b = '<div class="ops' + (os.length > 6 ? ' wide' : '') + '">' + os.map(o => '<label class="op"><input type="' + (q.type === 'one' ? 'radio' : 'checkbox') + '" name="' + nm(q) + '" value="' + esc(o[0]) + '"' + (cur.includes(o[0]) ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div>' +
          (q.other ? '<input class="fld" data-other="' + q.id + '" maxlength="120" placeholder="اكتبها هنا" aria-label="أخرى" value="' + esc(a[q.id + '_t']) + '"' + (cur.includes('other') ? '' : ' hidden') + '>' : '');
        if (q.amt) b = '<input class="fld" data-amt inputmode="numeric" maxlength="9" placeholder="' + esc(q.amt) + '" aria-label="' + esc(q.amt) + '" value="' + esc(a[q.id + '_n']) + '" style="margin-bottom:8px">' + b;
      } else if (q.type === 'select') b = '<select class="fld" data-v="' + q.id + '" aria-label="' + esc(q.q) + '"><option value="">اختر</option>' + q.o.map(o => '<option' + (v === o[0] ? ' selected' : '') + '>' + esc(o[0]) + '</option>').join('') + '</select>';
      else if (q.type === 'text1') b = '<input class="fld" data-v="' + q.id + '" maxlength="120" aria-label="' + esc(q.q) + '" value="' + esc(v) + '">';
      else if (q.type === 'text') b = '<textarea class="fld" data-v="' + q.id + '" maxlength="1500" aria-label="' + esc(q.q) + '">' + esc(v) + '</textarea>';
      else if (q.type === 'scale') b = scale(nm(q), v) + ends(q.l);
      else if (q.type === 'grid') b = q.rows.map(r => '<div class="gr" data-row="' + r[0] + '"><b>' + esc(r[1]) + '</b><div class="sc">' + q.o.map(o => '<label' + (o[1].length > 3 ? ' class="w"' : '') + '><input type="radio" name="' + nm(q) + '_' + r[0] + '" value="' + o[0] + '"' + ((v || {})[r[0]] === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div></div>').join('');
      else if (q.type === 'skills') b = P.skills.map(s => { const c = (v || {})[s[0]] || []; return '<div class="sk" data-sk="' + s[0] + '" role="group" aria-label="' + esc(s[1]) + '"><h3>' + esc(s[1]) + '</h3><p>' + esc(q.a) + '</p>' + scale('a_' + s[0], c[0], 'لا ينطبق') + ends(q.al) + (!q.b ? '</div>' :
          '<div data-b' + (+c[0] >= 3 ? '' : ' hidden') + '><p>' + esc(q.b) + '</p>' + scale('b_' + s[0], c[1], F.key === 'emp' ? 'لا أعلم' : '') + ends(q.bl) + '</div></div>'); }).join('');
      return '<fieldset data-q="' + q.id + '">' + leg + b + '</fieldset>';
    }
    const vis = s => s.q.filter(q => S.shown(q, a));
    function draw() {
      const L = steps(), s = L[st.step]; if (!s) return go(L.length - 1);
      el.innerHTML = '<div class="prog"><div><span>' + esc(s.t) + '</span><span>صفحة ' + (st.step + 1) + ' من ' + L.length + '</span></div><div class="seg5" aria-hidden="true">' + L.map((x, i) => '<i class="' + (i < st.step ? 'done' : i === st.step ? 'cur' : '') + '"><b></b></i>').join('') + '</div><small class="cnt" aria-live="polite"></small></div>' +
        (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '<form novalidate>' + s.q.map(field).join('') + '<p class="err" role="alert" hidden></p><div class="nav"><button type="button" class="btn alt" id="svB">السابق</button><button class="btn" id="svN">' + (st.step === L.length - 1 ? 'إرسال الإجابات' : 'التالي') + '</button></div></form>' + foot;
      const f = el.querySelector('form'); sync(s);
      f.addEventListener('change', e => { read(e.target, s); sync(s); save(); recheck(s); });
      f.addEventListener('input', e => { const t = e.target; if (t.dataset.v || t.dataset.other || t.dataset.amt != null) { read(t, s); sync(s); save(); recheck(s); } });
      f.onsubmit = e => { e.preventDefault(); next(s); };
      el.querySelector('#svB').onclick = () => { if (opt.history) history.back(); else go(st.step - 1); };
    }
    function read(t, s) {
      const fs = t.closest('fieldset'); if (!fs) return; const q = s.q.find(x => x.id === fs.dataset.q);
      if (t.dataset.other) { a[q.id + '_t'] = t.value.trim(); }
      else if (t.dataset.amt != null) { const n = t.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); a[q.id + '_n'] = n; if (n !== t.value) t.value = n; }
      else if (t.dataset.v) { a[q.id] = t.value.trim(); }
      else if (q.type === 'one') a[q.id] = t.value;
      else if (q.type === 'scale') a[q.id] = +t.value;
      else if (q.type === 'many') {
        let c = [...fs.querySelectorAll('input[type=checkbox]:checked')].map(x => x.value);
        if (q.excl && t.checked) c = q.excl.includes(t.value) ? [t.value] : c.filter(x => !q.excl.includes(x));
        if (q.max && c.length > q.max) c = c.filter(x => x !== t.value);
        fs.querySelectorAll('input[type=checkbox]').forEach(x => { x.checked = c.includes(x.value); }); a[q.id] = c;
      } else if (q.type === 'grid') { a[q.id] = a[q.id] || {}; a[q.id][t.closest('[data-row]').dataset.row] = t.value; }
      else if (q.type === 'skills') { const r = t.closest('[data-sk]'), o = a.sk = a.sk || {}, c = o[r.dataset.sk] = o[r.dataset.sk] || [null, null], val = t.value === 'x' ? 'x' : +t.value;
        if (t.name[0] === 'a') { c[0] = val; if (q.b) { const on = val >= 3; r.querySelector('[data-b]').hidden = !on; if (!on) { c[1] = null; r.querySelectorAll('[data-b] input').forEach(x => { x.checked = false; }); } } } else c[1] = val; r.classList.remove('miss'); }
      fs.classList.remove('miss');
    }
    function sync(s) {
      s.q.forEach(q => { const fs = el.querySelector('[data-q="' + q.id + '"]'); fs.hidden = !S.shown(q, a);
        const cur = [].concat(a[q.id] || []);
        if (q.other) { const o = fs.querySelector('[data-other]'); o.hidden = !cur.includes('other'); }
        const nw = !fs.hidden && !!q.when && s.q.some(x => x.id === q.when[0]); fs.classList.toggle('new', nw && !done(q));
        if (q.type === 'skills') P.skills.forEach(k => { const c = (a.sk || {})[k[0]] || [], b = fs.querySelector('[data-sk="' + k[0] + '"] [data-b]'); if (b) b.classList.toggle('new', !b.hidden && c[1] == null); });
        if (q.type === 'many' && q.max) fs.querySelectorAll('input[type=checkbox]').forEach(x => { x.disabled = !x.checked && cur.length >= q.max && !(q.excl || []).includes(x.value); }); });
      // ✓ أخضر لما أُجيب، وشريط الصفحة يمتلئ مع كل إجابة
      let n = 0, all = 0; units(s).forEach(u => { u.el.classList.toggle('ok', u.done); if (!u.opt) { all++; if (u.done) n++; } });
      const p = el.querySelector('.prog'); if (!p) return; p.classList.toggle('full', n === all);
      p.querySelector('.cur b').style.width = (all ? n / all * 100 : 100) + '%';
      p.querySelector('.cnt').textContent = !all ? 'أسئلة هذه الصفحة اختيارية' : n === all ? '✓ اكتملت هذه الصفحة' : 'أجبت عن ' + n + ' من ' + all + ' في هذه الصفحة';
    }
    const has = v => !(v == null || v === '' || (Array.isArray(v) && !v.length));
    const done = q => q.type === 'grid' ? q.rows.every(r => (a[q.id] || {})[r[0]]) : has(a[q.id]) || !!(q.amt && a[q.id + '_n']);
    function units(s) {
      return vis(s).flatMap(q => { const fs = el.querySelector('[data-q="' + q.id + '"]');
        if (q.type === 'skills') return P.skills.map(k => { const c = (a.sk || {})[k[0]] || []; return { el: fs.querySelector('[data-sk="' + k[0] + '"]'), done: c[0] != null && !(q.b && c[0] >= 3 && c[1] == null), opt: q.opt }; });
        if (q.type === 'grid') return q.rows.map(r => ({ el: fs.querySelector('[data-row="' + r[0] + '"]'), done: !!(a[q.id] || {})[r[0]], opt: q.opt }));
        return [{ el: fs, done: done(q), opt: q.opt }]; });
    }
    function missing(s) {
      const bad = [];
      vis(s).forEach(q => { const v = a[q.id], fs = el.querySelector('[data-q="' + q.id + '"]'); if (q.opt) return;
        if (q.type === 'skills') P.skills.forEach(k => { const c = (v || {})[k[0]] || []; if (c[0] == null || (q.b && c[0] >= 3 && c[1] == null)) bad.push(fs.querySelector('[data-sk="' + k[0] + '"]')); });
        else if (q.type === 'grid') q.rows.forEach(r => { if (!(v || {})[r[0]]) bad.push(fs.querySelector('[data-row="' + r[0] + '"]')); });
        else if (v == null || v === '' || (Array.isArray(v) && !v.length)) bad.push(fs); });
      return bad;
    }
    // تُرسل إجابات الأسئلة الظاهرة فقط
    function clean() {
      const o = {}; steps().forEach(s => vis(s).forEach(q => { if (a[q.id] != null && a[q.id] !== '') o[q.id] = a[q.id]; if (q.other && [].concat(a[q.id] || []).includes('other') && a[q.id + '_t']) o[q.id + '_t'] = a[q.id + '_t']; if (q.amt && a[q.id + '_n']) o[q.id + '_n'] = a[q.id + '_n']; })); return o;
    }
    // ما يراه المجيب مختارًا هو المرجع، حتى لو فات المتصفح إبلاغنا به
    function harvest(s) {
      el.querySelectorAll('input[type=radio]:checked').forEach(t => { if (!t.closest('fieldset').hidden) read(t, s); });
      s.q.filter(q => q.type === 'many').forEach(q => { const c = [...el.querySelectorAll('[data-q="' + q.id + '"] input[type=checkbox]:checked')].map(x => x.value); if (c.length) a[q.id] = c; });
      el.querySelectorAll('[data-v],[data-other],[data-amt]').forEach(t => read(t, s)); sync(s); save();
    }
    function flag(s) {
      el.querySelectorAll('.miss').forEach(x => x.classList.remove('miss'));
      const bad = missing(s), er = el.querySelector('.err'), n = bad.length;
      bad.forEach(x => { x.classList.add('miss'); if (x.dataset.sk) x.dataset.need = ((a.sk || {})[x.dataset.sk] || [])[0] == null ? '' : 'b'; });
      er.hidden = !n; er.textContent = n === 1 ? 'بقيت إجابة واحدة في هذه الصفحة، وهي معلّمة بالأحمر.' : n === 2 ? 'بقيت إجابتان في هذه الصفحة، وهما معلّمتان بالأحمر.' : 'بقي في هذه الصفحة إجابات ناقصة عددها ' + n + '، وهي معلّمة بالأحمر.';
      return bad;
    }
    // بعد ظهور التنبيه تتحدث الرسالة مع كل إجابة، ولا تبقى رسالة قديمة
    const recheck = s => { if (el.querySelector('.miss')) flag(s); else { const er = el.querySelector('.err'); if (er) er.hidden = true; } };
    async function next(s) {
      harvest(s); const bad = flag(s), er = el.querySelector('.err');
      if (bad.length) { bad[0].scrollIntoView({ block: 'center' }); const i = bad[0].querySelector((bad[0].dataset.need === 'b' ? '[data-b] ' : '') + 'input,' + (bad[0].dataset.need === 'b' ? '[data-b] ' : '') + 'select,textarea'); if (i) i.focus({ preventScroll: true }); return; }
      if (st.step < steps().length - 1) return go(st.step + 1);
      if (busy) return; busy = true; const b = el.querySelector('#svN'); b.disabled = true; b.textContent = 'جارٍ الإرسال…'; er.hidden = true;
      try {
        const r = await opt.api.submit({ program: P.key, form: F.key, cid: st.cid, answers: clean(), src: opt.src || a.src || null, code: opt.code || null, secs: Math.min(86400, Math.round((Date.now() - (st.t0 || Date.now())) / 1000)), version: opt.rev || 0 });
        if (!r.ok) { const w = { closed: 'الاستبانة مغلقة الآن.', used: 'سبق استخدام رابط الدعوة هذا.', busy: 'الضغط كبير الآن. انتظر دقيقة ثم أرسل مرة أخرى.' }[r.reason] || 'لم تُقبل الإجابات. حاول مرة أخرى.'; throw new Error(w); }
        put(KEY, null); put(DONE, 1); if (opt.history) history.replaceState({ sv: 'done' }, ''); alive = false; thanks();
      } catch (e) { er.hidden = false; er.textContent = (e.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذر الإرسال. تأكد من الإنترنت ثم اضغط مرة أخرى.') + ' إجاباتك محفوظة على جهازك.'; b.disabled = false; b.textContent = 'إرسال الإجابات'; }
      busy = false;
    }
    function thanks() {
      if (opt.preview) return msg('انتهت المعاينة', 'لم تُحفظ أي إجابة.');
      const o = (opt.others || []).filter(k => !get('survey-' + k + '-' + F.key + (opt.demo ? '-demo' : '') + '-done'))[0];
      msg('وصلت إجابتك، شكرًا لك', F.thanks || 'ستُعرض النتائج مجمعة في دراسة جدوى البرنامج.', o ? '<p>هل يهمك أيضًا برنامج «' + esc(S.programs[o].name) + '»؟ الإجابة عنه اختيارية.</p><button class="btn alt" id="svO">أجب عن البرنامج الآخر</button>' : '');
      const b = el.querySelector('#svO'); if (b) b.onclick = () => opt.nav({ program: o, form: F.key }); if (opt.onDone) opt.onDone();
    }
    if (get(DONE)) { thanks(); el.querySelector('h2').textContent = 'سبق أن أرسلت إجابتك عن هذا البرنامج من هذا الجهاز'; return; }
    if (opt.history) { history.replaceState({ sv: -1 }, ''); root.addEventListener('popstate', e => { if (!alive || mine !== turn) return; const n = (e.state || {}).sv; if (typeof n === 'number') go(n, true); }); }
    st.step = -1; start();
  }

  /* المدخل: يسأل القاعدة عمّا هو معروض، ثم يعرض الاختيار أو يفتح الاستبانة مباشرة */
  async function open(el, opt) {
    const say = (t, d, b) => { el.className = 'sv'; el.innerHTML = HEAD + '<div class="msg"><h2>' + esc(t) + '</h2><p>' + esc(d) + '</p>' + (b ? '<button class="btn">' + b + '</button>' : '') + '</div>'; };
    turn++; const mine = turn; let r = opt.status;
    if (!r) { el.className = 'sv'; el.innerHTML = HEAD + '<div class="msg"><p>جارٍ الفتح…</p></div>'; }
    try { if (!r) r = await opt.api.status(opt.code); if (mine !== turn) return; if (opt.onStatus) opt.onStatus(r); } catch (e) { say('تعذر فتح الاستبيان', 'تأكد من الإنترنت ثم أعد المحاولة.', 'إعادة المحاولة'); el.querySelector('button').onclick = () => open(el, opt); return; }
    r = Object.assign({}, r, { programs: r.programs.filter(p => S.programs[p.program]) }); const LP = {}; r.programs.forEach(p => { LP[p.program] = S.live(S.def(p.program, p.content)); });
    const form = ['emp', 'stu'].includes(opt.form) ? opt.form : null, used = r.used || [];
    const on = r.programs.filter(p => S.programs[p.program] && (form ? p[form] : p.emp || p.stu)).filter(p => !(form === 'emp' && used.includes(p.program)));
    if (!on.length) return used.length ? say('سبق استخدام رابط الدعوة هذا', 'شكرًا لمشاركة جهتكم.') : say('الاستبيان غير متاح الآن', 'لم يبدأ استقبال الإجابات بعد، أو انتهت مدته.');
    const cur = on.find(p => p.program === opt.program) || (on.length === 1 ? on[0] : null);
    if (cur && form) return mount(el, Object.assign({}, opt, { program: cur.program, form, def: LP[cur.program], rev: cur.rev, contact: cur.contact, others: on.filter(p => p !== cur).map(p => p.program) }));
    // ترتيب عشوائي حتى لا يستفيد برنامج من ظهوره أولًا
    if (on.length > 1 && Math.random() < .5) on.reverse();
    const band = (t, x) => HEAD + '<div class="band"><h1>' + esc(t) + '</h1><small>' + esc(x) + '</small></div>', card = (cls, d, t, x) => '<button class="' + cls + '" ' + d + '><b>' + esc(t) + '</b><span>' + esc(x) + '</span></button>';
    if (!cur) { el.className = 'sv any'; el.innerHTML = band('استبيان برامج الدراسات العليا المقترحة', 'رأيك يساعد المعهد في اختيار البرنامج وتطويره') + '<p class="lead">أي البرنامجين أقرب إلى ' + (form === 'emp' ? 'عمل جهتكم' : 'اهتمامك') + '؟</p><nav class="pick">' + on.map(p => { const P = LP[p.program]; return card(P.key, 'data-p="' + P.key + '"', P.name, P.desc) }).join('') + '</nav><p class="fine">لو يهمك الاثنان، يمكنك الإجابة عن الثاني بعد إرسال الأول.</p>'; }
    else { const P = LP[cur.program]; el.className = 'sv ' + P.key; el.innerHTML = band(P.name, 'برنامج مقترح' + (P.tag ? ': ' + P.tag : '')) + '<p class="lead">من أنت؟</p><nav class="pick">' + ['emp', 'stu'].filter(f => cur[f]).map(f => card(P.key, 'data-f="' + f + '"', f === 'emp' ? 'جهة عمل' : 'طالب أو خريج', P.forms[f].who)).join('') + '</nav>' + (on.length > 1 ? '<p style="margin-top:22px"><button class="btn alt" data-back>اختيار برنامج آخر</button></p>' : ''); }
    el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => opt.nav({ program: b.dataset.p, form }); });
    el.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => opt.nav({ program: cur.program, form: b.dataset.f }); });
    const bk = el.querySelector('[data-back]'); if (bk) bk.onclick = () => opt.nav({ program: null, form });
  }
  root.SurveyApp = { open, esc, contact };
})(window);

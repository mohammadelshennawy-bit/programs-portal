/* صفحة الاستبانة: SurveyApp.mount(عنصر، {form, api, src, code, history}) */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = root.SURVEY;
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function mount(el, opt) {
    const F = Object.assign({}, S.forms[opt.form]), P = S.PROGRAM, KEY = 'survey-' + F.key + (opt.demo ? '-demo' : ''), DONE = KEY + '-done';
    const st = get(KEY) || { a: {}, step: -1, cid: uuid(), t0: 0 };
    // القناة معروفة من الرابط، فلا داعي للسؤال عنها
    if (opt.src) F.steps = F.steps.map(s => Object.assign({}, s, { q: s.q.filter(q => q.id !== 'src') }));
    const a = st.a; let busy = false, alive = true;
    el.className = 'sv ' + F.key;
    const steps = () => F.steps.filter(s => S.shown(s, a));
    const save = () => put(KEY, st);
    const foot = '<p class="ft">' + esc(P.org) + (P.contact ? '<br>للاستفسار: ' + esc(P.contact) : '') + '</p>';
    const top = () => { if (opt.embedded) el.scrollIntoView({ block: 'start' }); else scrollTo(0, 0); };
    const msg = (t, d, x) => { el.innerHTML = '<div class="msg"><h2 tabindex="-1">' + esc(t) + '</h2><p>' + esc(d) + '</p>' + (x || '') + '</div>' + foot; top(); el.querySelector('h2').focus({ preventScroll: true }); };

    function start() {

      el.innerHTML = '<div class="band"><small>' + esc(P.name) + '</small><h1>' + esc(F.title) + '</h1><small>' + esc(F.who) + '</small></div>' +
        '<p class="lead">' + esc(F.intro) + '</p><dl>' + P.card.map(c => '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>').join('') + '</dl>' +
        '<p class="fine">المشاركة طوعية، ويمكنك التوقف في أي وقت. لا نطلب اسمك ولا رقمك' + (F.key === 'emp' ? '، ولا نحفظ اسم الجهة مع الإجابة' : '') + '. تُعرض النتائج مجمعة لأغراض دراسة الجدوى. الاستبانة ' + F.steps.length + ' صفحات، وتُحفظ إجاباتك على جهازك حتى ترسلها.</p>' +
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
      const v = a[q.id], leg = q.q ? '<legend>' + esc(q.q) + (q.opt ? ' <small>اختياري</small>' : '') + (q.type === 'many' ? '<small>' + (q.max ? 'اختر حتى ' + q.max : 'يمكنك اختيار أكثر من إجابة') + '</small>' : '') + (q.hint ? '<small>' + esc(q.hint) + '</small>' : '') + '</legend>' : '';
      let b = '';
      if (q.type === 'one' || q.type === 'many') {
        const os = S.opts(q), cur = q.type === 'many' ? v || [] : [v];
        b = '<div class="ops' + (os.length > 6 ? ' wide' : '') + '">' + os.map(o => '<label class="op"><input type="' + (q.type === 'one' ? 'radio' : 'checkbox') + '" name="' + nm(q) + '" value="' + o[0] + '"' + (cur.includes(o[0]) ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div>' +
          (q.other ? '<input class="fld" data-other="' + q.id + '" maxlength="120" placeholder="اكتبها هنا" aria-label="أخرى" value="' + esc(a[q.id + '_t']) + '"' + (cur.includes('other') ? '' : ' hidden') + '>' : '');
      } else if (q.type === 'select') b = '<select class="fld" data-v="' + q.id + '" aria-label="' + esc(q.q) + '"><option value="">اختر</option>' + q.o.map(o => '<option' + (v === o[0] ? ' selected' : '') + '>' + esc(o[0]) + '</option>').join('') + '</select>';
      else if (q.type === 'text1') b = '<input class="fld" data-v="' + q.id + '" maxlength="120" aria-label="' + esc(q.q) + '" value="' + esc(v) + '">';
      else if (q.type === 'text') b = '<textarea class="fld" data-v="' + q.id + '" maxlength="1500" aria-label="' + esc(q.q) + '">' + esc(v) + '</textarea>';
      else if (q.type === 'scale') b = scale(nm(q), v) + ends(q.l);
      else if (q.type === 'grid') b = q.rows.map(r => '<div class="gr" data-row="' + r[0] + '"><b>' + esc(r[1]) + '</b><div class="sc">' + q.o.map(o => '<label' + (o[1].length > 3 ? ' class="w"' : '') + '><input type="radio" name="' + nm(q) + '_' + r[0] + '" value="' + o[0] + '"' + ((v || {})[r[0]] === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>').join('') + '</div></div>').join('');
      else if (q.type === 'skills') b = S.SKILLS.map(s => { const c = (v || {})[s[0]] || []; return '<div class="sk" data-sk="' + s[0] + '" role="group" aria-label="' + esc(s[1]) + '"><h3>' + esc(s[1]) + '</h3><p>' + esc(q.a) + '</p>' + scale('a_' + s[0], c[0], 'لا ينطبق') + ends(q.al) +
          '<div data-b' + (+c[0] >= 3 ? '' : ' hidden') + '><p>' + esc(q.b) + '</p>' + scale('b_' + s[0], c[1], F.key === 'emp' ? 'لا أعلم' : '') + ends(q.bl) + '</div></div>'; }).join('');
      return '<fieldset data-q="' + q.id + '">' + leg + b + '</fieldset>';
    }
    const vis = s => s.q.filter(q => S.shown(q, a));
    function draw() {
      const L = steps(), s = L[st.step]; if (!s) return go(L.length - 1);
      el.innerHTML = '<div class="prog"><div><span>' + esc(s.t) + '</span><span>' + (st.step + 1) + ' من ' + L.length + '</span></div><i><b style="width:' + ((st.step + 1) / L.length * 100) + '%"></b></i></div>' +
        (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '<form novalidate>' + s.q.map(field).join('') + '<p class="err" role="alert" hidden></p><div class="nav"><button type="button" class="btn alt" id="svB">السابق</button><button class="btn" id="svN">' + (st.step === L.length - 1 ? 'إرسال الإجابات' : 'التالي') + '</button></div></form>' + foot;
      const f = el.querySelector('form'); sync(s);
      f.addEventListener('change', e => { read(e.target, s); sync(s); save(); });
      f.addEventListener('input', e => { const t = e.target; if (t.dataset.v || t.dataset.other) { read(t, s); save(); } });
      f.onsubmit = e => { e.preventDefault(); next(s); };
      el.querySelector('#svB').onclick = () => { if (opt.history) history.back(); else go(st.step - 1); };
    }
    function read(t, s) {
      const fs = t.closest('fieldset'); if (!fs) return; const q = s.q.find(x => x.id === fs.dataset.q);
      if (t.dataset.other) { a[q.id + '_t'] = t.value.trim(); }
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
        if (t.name[0] === 'a') { c[0] = val; const on = val >= 3; r.querySelector('[data-b]').hidden = !on; if (!on) { c[1] = null; r.querySelectorAll('[data-b] input').forEach(x => { x.checked = false; }); } } else c[1] = val; r.classList.remove('miss'); }
      fs.classList.remove('miss');
    }
    function sync(s) {
      s.q.forEach(q => { const fs = el.querySelector('[data-q="' + q.id + '"]'); fs.hidden = !S.shown(q, a);
        const cur = [].concat(a[q.id] || []);
        if (q.other) { const o = fs.querySelector('[data-other]'); o.hidden = !cur.includes('other'); }
        if (q.type === 'many' && q.max) fs.querySelectorAll('input[type=checkbox]').forEach(x => { x.disabled = !x.checked && cur.length >= q.max && !(q.excl || []).includes(x.value); }); });
    }
    function missing(s) {
      const bad = [];
      vis(s).forEach(q => { const v = a[q.id], fs = el.querySelector('[data-q="' + q.id + '"]'); if (q.opt) return;
        if (q.type === 'skills') S.SKILLS.forEach(k => { const c = (v || {})[k[0]] || []; if (c[0] == null || (c[0] >= 3 && c[1] == null)) bad.push(fs.querySelector('[data-sk="' + k[0] + '"]')); });
        else if (q.type === 'grid') { if (q.rows.some(r => !(v || {})[r[0]])) bad.push(fs); }
        else if (v == null || v === '' || (Array.isArray(v) && !v.length)) bad.push(fs); });
      return bad;
    }
    // تُرسل إجابات الأسئلة الظاهرة فقط
    function clean() {
      const o = {}; steps().forEach(s => vis(s).forEach(q => { if (a[q.id] != null && a[q.id] !== '') o[q.id] = a[q.id]; if (q.other && [].concat(a[q.id] || []).includes('other') && a[q.id + '_t']) o[q.id + '_t'] = a[q.id + '_t']; })); return o;
    }
    async function next(s) {
      el.querySelectorAll('.miss').forEach(x => x.classList.remove('miss'));
      const bad = missing(s), er = el.querySelector('.err');
      if (bad.length) { bad.forEach(x => x.classList.add('miss')); er.hidden = false; er.textContent = bad.length === 1 ? 'بقي سؤال واحد في هذه الصفحة.' : 'بقي ' + bad.length + ' أسئلة في هذه الصفحة.'; bad[0].scrollIntoView({ block: 'center' }); const i = bad[0].querySelector('input,select,textarea'); if (i) i.focus({ preventScroll: true }); return; }
      if (st.step < steps().length - 1) return go(st.step + 1);
      if (busy) return; busy = true; const b = el.querySelector('#svN'); b.disabled = true; b.textContent = 'جارٍ الإرسال…'; er.hidden = true;
      try {
        const r = await opt.api.submit({ form: F.key, cid: st.cid, answers: clean(), src: opt.src || a.src || null, code: opt.code || null, secs: Math.min(86400, Math.round((Date.now() - (st.t0 || Date.now())) / 1000)), version: S.version });
        if (!r.ok) { const w = { closed: 'الاستبانة مغلقة الآن.', used: 'سبق استخدام رابط الدعوة هذا.', busy: 'الضغط كبير الآن. انتظر دقيقة ثم أرسل مرة أخرى.' }[r.reason] || 'لم تُقبل الإجابات. حاول مرة أخرى.'; throw new Error(w); }
        put(KEY, null); put(DONE, 1); if (opt.history) history.replaceState({ sv: 'done' }, ''); alive = false; thanks();
      } catch (e) { er.hidden = false; er.textContent = (e.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذر الإرسال. تأكد من الإنترنت ثم اضغط مرة أخرى.') + ' إجاباتك محفوظة على جهازك.'; b.disabled = false; b.textContent = 'إرسال الإجابات'; }
      busy = false;
    }
    function thanks() {
      msg('وصلت إجابتك، شكرًا لك', 'ستُعرض النتائج مجمعة في دراسة جدوى البرنامج.', opt.demo ? '<button class="btn alt" id="svR">تجربة إجابة جديدة</button>' : '');
      const r = el.querySelector('#svR'); if (r) r.onclick = () => { put(DONE, null); mount(el, opt); }; if (opt.onDone) opt.onDone();
    }
    (async () => {
      if (get(DONE) && !opt.demo) return msg('سبق أن أرسلت إجابتك من هذا الجهاز', 'شكرًا لك. تكفينا إجابة واحدة من كل شخص.');
      el.innerHTML = '<div class="msg"><p>جارٍ الفتح…</p></div>';
      try { const r = await opt.api.status(F.key, opt.code); if (!r.open) return msg('الاستبانة غير متاحة الآن', 'لم يبدأ استقبال الإجابات بعد، أو انتهت مدته.'); if (r.used) return msg('سبق استخدام رابط الدعوة هذا', 'شكرًا لمشاركة جهتكم.'); }
      catch (e) { msg('تعذر فتح الاستبانة', 'تأكد من الإنترنت ثم أعد المحاولة.', '<button class="btn" id="svA">إعادة المحاولة</button>'); el.querySelector('#svA').onclick = () => mount(el, opt); return; }
      if (opt.history) { history.replaceState({ sv: -1 }, ''); root.addEventListener('popstate', e => { if (!alive) return; const n = (e.state || {}).sv; if (typeof n === 'number') go(n, true); }); }
      st.step = -1; start();
    })();
  }
  root.SurveyApp = { mount, esc };
})(window);

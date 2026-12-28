/* الصفحة الرئيسية لنسخة محمد: عند فتح الرابط يختار المشروع بنفسه بدل الدخول
   مباشرة لمشروع جديد. طبقة فوق المحرر الحالي، لا تغيّر الحفظ ولا الاستيراد.
   تُتخطى عند روابط المشاركة/الغرف (#fp= / #fpd= / #room=) أو ?open=editor. */
(function () {
  'use strict';
  var skip = /^#(fp|fpd|room)=/.test(location.hash || '') ||
    /[?&]open=editor\b/.test(location.search || '');
  if (skip) return;

  var escHtml = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  window.showHomePage = function (savedAuto) {
    var old = document.getElementById('homePage');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'homePage';
    el.dir = 'rtl';
    el.lang = 'ar';
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;' +
      'background:#11161e;color:#f2f5f9;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;' +
      'display:flex;align-items:flex-start;justify-content:center;padding:28px 16px;box-sizing:border-box';
    var card = 'display:block;width:100%;text-align:right;cursor:pointer;border:1px solid #2b3646;' +
      'background:#1a222e;color:#f2f5f9;border-radius:14px;padding:18px;margin:0 0 12px;font:inherit';
    var title = 'display:block;font-size:19px;font-weight:700;margin-bottom:6px';
    var sub = 'display:block;font-size:14px;color:#a9b6c6;line-height:1.6';
    el.innerHTML =
      '<div style="width:100%;max-width:560px">' +
      '<h1 style="font-size:26px;margin:8px 0 6px">مخططاتي</h1>' +
      '<p style="color:#a9b6c6;margin:0 0 22px;line-height:1.7">اختر المشروع الذي تريد فتحه:</p>' +
      '<button type="button" data-home="apartment" style="' + card + '">' +
        '<span style="' + title + '">🏠 مخطط الشقة</span>' +
        '<span style="' + sub + '">المخطط المحفوظ في نسختك، يفتح في المحرر جاهزًا للتعديل.</span></button>' +
      (savedAuto && savedAuto.floors
        ? '<button type="button" data-home="last" style="' + card + '">' +
          '<span style="' + title + '">↩ آخر مشروع</span>' +
          '<span style="' + sub + '">' + escHtml(savedAuto.name || 'المشروع الأخير') +
          ' — كما تركته آخر مرة في هذا المتصفح.</span></button>'
        : '') +
      '<button type="button" data-home="new" style="' + card + '">' +
        '<span style="' + title + '">➕ مشروع جديد</span>' +
        '<span style="' + sub + '">يفتح المحرر فارغًا لبدء مخطط من الصفر.</span></button>' +
      '<div id="homeSaved"></div>' +
      '<p id="homeMsg" style="color:#ffb4a2;min-height:22px;line-height:1.7"></p>' +
      '</div>';
    document.body.appendChild(el);

    var msg = function (t) { el.querySelector('#homeMsg').textContent = t || ''; };
    var close = function () { el.remove(); try { fit(); } catch (e) { } };

    el.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-home]');
      if (!btn) return;
      var what = btn.getAttribute('data-home');
      if (what === 'last') { close(); return; }
      if (what === 'new') {
        try { P = newProject(); loadProject(P); } catch (err) { msg('تعذّر فتح مشروع جديد.'); return; }
        close(); return;
      }
      if (what === 'apartment') {
        btn.disabled = true; msg('جارٍ تحميل مخطط الشقة…');
        fetch('plans/plan-mohammad.json', { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (plan) {
            if (!plan || !plan.floors) throw new Error('bad plan');
            loadProject(plan, 'فُتح مخطط الشقة');
            close();
          })
          .catch(function () {
            btn.disabled = false;
            msg('تعذّر تحميل مخطط الشقة، تحقق من الاتصال وحاول مرة أخرى.');
          });
        return;
      }
      if (what.indexOf('saved:') === 0) {
        var name = what.slice(6);
        dbGet('projects', name).then(function (it) {
          if (it && it.project && it.project.floors) { loadProject(it.project); close(); }
          else msg('تعذّر فتح هذا المشروع المحفوظ.');
        }).catch(function () { msg('تعذّر فتح هذا المشروع المحفوظ.'); });
      }
    });

    // المشاريع المحفوظة محليًا في هذا المتصفح (إن وجدت)
    if (typeof dbGetAll === 'function') {
      dbGetAll('projects').then(function (list) {
        list = (list || []).filter(function (it) { return it && it.name && it.project; })
          .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
        if (!list.length || !document.body.contains(el)) return;
        var box = el.querySelector('#homeSaved');
        box.innerHTML = '<h2 style="font-size:17px;margin:20px 0 12px">المحفوظة في هذا المتصفح</h2>' +
          list.map(function (it) {
            return '<button type="button" data-home="saved:' + escHtml(it.name) + '" style="' + card + '">' +
              '<span style="' + title + '">💾 ' + escHtml(it.name) + '</span></button>';
          }).join('');
      }).catch(function () { });
    }
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelectorAll('.nav-link');
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    }
  });

  const revealItems = document.querySelectorAll('.metric-box, .schedule-card, .info-item');

  revealItems.forEach((item, index) => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(12px)';
    item.style.transition = 'opacity 0.7s ease, transform 0.7s ease';

    setTimeout(() => {
      item.style.opacity = '1';
      item.style.transform = 'translateY(0)';
    }, 120 * (index + 1));
  });
});

/* ===== نموذج الحجز: يفتح واتساب برسالة جاهزة (بدون سيرفر) ===== */
(function () {
  // رقم واتساب المركز اللي بيستقبل الحجز (بصيغة دولية بدون + أو أصفار)
  var CLINIC_WHATSAPP = '201062728370';

  // مواعيد العمل (نفس جدول الصفحة). الأيام: 0=الأحد ... 6=السبت. start/end بالساعات (24)
  var HOURS = {
    women: {
      6: [17, 21], 0: [12, 17], 1: [17, 21], 2: [12, 17], 3: [17, 21], 4: [12, 17]
    },
    men: {
      0: [17, 22], 2: [17, 22], 4: [17, 22]
    }
  };
  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  var form = document.getElementById('bookingForm');
  if (!form) return;
  var el = function (id) { return document.getElementById(id); };
  var fDate = el('fDate'), fGender = el('fGender'), fTime = el('fTime');

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function label(h) {
    var suffix = h >= 12 && h < 17 ? 'ظهراً' : (h >= 17 ? 'مساءً' : 'صباحاً');
    var hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ':00 ' + suffix;
  }

  var today = new Date();
  fDate.min = ymd(today);
  var max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);
  fDate.max = ymd(max);

  function setError(id, msg) {
    var s = form.querySelector('.err[data-for="' + id + '"]');
    if (s) s.textContent = msg || '';
    var inp = el(id);
    if (inp) inp.classList.toggle('invalid', !!msg);
  }

  function slotsFor(gender, dateStr) {
    if (!gender || !dateStr) return null;
    var day = parseDate(dateStr).getDay();
    var range = HOURS[gender][day];
    if (!range) return [];
    var out = [];
    for (var h = range[0]; h < range[1]; h++) {
      var ok = true;
      if (dateStr === ymd(new Date())) {
        var now = new Date();
        ok = h > now.getHours();
      }
      if (ok) out.push(h);
    }
    return out;
  }

  function refreshTimes() {
    var slots = slotsFor(fGender.value, fDate.value);
    fTime.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    if (slots === null) {
      first.textContent = 'اختر القسم والتاريخ أولاً';
      fTime.disabled = true;
    } else if (slots.length === 0) {
      first.textContent = 'لا توجد مواعيد في هذا اليوم';
      fTime.disabled = true;
      var d = parseDate(fDate.value).getDay();
      setError('fDate', d === 5 ? 'الجمعة المركز مغلق' : 'لا توجد مواعيد لهذا القسم في ' + DAY_NAMES[d] + '، اختر يوماً آخر');
    } else {
      first.textContent = 'اختر الميعاد';
      fTime.disabled = false;
      setError('fDate', '');
    }
    fTime.appendChild(first);
    (slots || []).forEach(function (h) {
      var o = document.createElement('option');
      o.value = h;
      o.textContent = label(h) + ' - ' + label(h + 1);
      fTime.appendChild(o);
    });
  }
  fDate.addEventListener('change', refreshTimes);
  fGender.addEventListener('change', refreshTimes);

  function normalizePhone(v) {
    var d = v.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x660); })
             .replace(/[^\d]/g, '');
    if (d.indexOf('20') === 0 && d.length === 12) d = '0' + d.slice(2);
    return d;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    var name = el('fName').value.trim();
    var phone = normalizePhone(el('fPhone').value);
    ['fName', 'fPhone', 'fService', 'fGender', 'fDate', 'fTime'].forEach(function (id) { setError(id, ''); });

    if (name.length < 3) { setError('fName', 'اكتب الاسم (3 حروف على الأقل)'); ok = false; }
    if (!/^01[0125]\d{8}$/.test(phone)) { setError('fPhone', 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'); ok = false; }
    if (!el('fService').value) { setError('fService', 'اختر الخدمة'); ok = false; }
    if (!fGender.value) { setError('fGender', 'اختر القسم'); ok = false; }
    if (!fDate.value) { setError('fDate', 'اختر التاريخ'); ok = false; }
    else if (fDate.value < fDate.min) { setError('fDate', 'التاريخ فات، اختر يوماً قادماً'); ok = false; }
    else if (slotsFor(fGender.value, fDate.value) && slotsFor(fGender.value, fDate.value).length === 0) {
      refreshTimes(); ok = false;
    }
    if (!fTime.value) { if (!fTime.disabled) setError('fTime', 'اختر الميعاد'); ok = false; }
    if (!ok) {
      var bad = form.querySelector('.invalid');
      if (bad) bad.focus();
      return;
    }

    var h = +fTime.value;
    var d = parseDate(fDate.value);
    var isW = fGender.value === 'women';
    var msg = [
      'السلام عليكم، ' + (isW ? 'عايزة' : 'عايز') + ' أحجز موعد في مركز بداية للعلاج الطبيعي:',
      'الاسم: ' + name,
      'رقم الموبايل: ' + phone,
      'الخدمة: ' + el('fService').value,
      'القسم: ' + (fGender.value === 'women' ? 'النساء' : 'الرجال'),
      'التاريخ: ' + DAY_NAMES[d.getDay()] + ' ' + fDate.value,
      'الميعاد: ' + label(h) + ' - ' + label(h + 1),
      'برجاء تأكيد الحجز. شكراً.'
    ].join('\n');
    window.open('https://wa.me/' + CLINIC_WHATSAPP + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();

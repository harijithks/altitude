// Calm, dashboard-style digest email. Table layout + inline styles so Gmail, Outlook and Apple Mail render it the same.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const count = a => Array.isArray(a) ? a.length : 0;
const IST_OFFSET = 5.5 * 3600e3;

function istNow() { return new Date(Date.now() + IST_OFFSET); }
function istDate(d = istNow()) { return d.toISOString().slice(0, 10); }
function greeting() {
  const h = istNow().getUTCHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
function daysUntil(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(...istDate().split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)));
  return Math.round((target - today) / 864e5);
}
const gentle = pct => pct === 100 ? 'Every good habit is done. Rest well.'
  : pct >= 50 ? 'You are well on your way. Gentle progress is still progress.'
  : pct > 0 ? 'A good start. Choose one small thing for the rest of the day.'
  : 'A fresh page. Begin with the smallest step you can manage.';

export function summarise(data) {
  const today = istDate();
  const goods = (data.habits || []).filter(h => h.type === 'good');
  const done = goods.filter(h => ((data.hlog || {})[today] || {})[h.id] === 'done').length;
  const exam = (data.jobs || []).filter(j => j.status === 'Active' && j.examDate && j.examDate >= today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
  return {
    habits: { done, total: goods.length },
    pct: goods.length ? Math.round(done / goods.length * 100) : 0,
    openTasks: (data.tasks || []).filter(t => t.status !== 'Completed').length,
    exam: exam ? { name: exam.name || 'Your exam', date: exam.examDate, days: daysUntil(exam.examDate) } : null,
    milestones: count(data.miles),
    roles: count(data.roles)
  };
}

const C = {
  bg: '#f5f2ec', card: '#ffffff', ink: '#2f3d38', soft: '#6f7f78', line: '#e6e1d7',
  sage: '#7fa797', sageDeep: '#4f7a6b', sageTrack: '#e4ede8', clay: '#c9977f', mist: '#eef4f1'
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";

export function renderEmail({ data, quote, ts, attached, appUrl }) {
  const s = summarise(data);
  const exam = s.exam
    ? `${s.exam.days > 0 ? `${s.exam.days} days` : s.exam.days === 0 ? 'Today' : 'Passed'} · ${esc(s.exam.name)}`
    : 'Nothing scheduled';
  const lastSave = ts ? new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'not yet';
  const dateLine = istNow().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const row = (label, value, last = false) => `
    <tr><td style="padding:14px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font:400 14px/1.4 ${SANS};color:${C.soft}">${esc(label)}</td>
    <td align="right" style="padding:14px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font:600 15px/1.4 ${SANS};color:${C.ink}">${value}</td></tr>`;

  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Altitude</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.bg};">
<tr><td align="center" style="padding:36px 14px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;">

  <!-- Header -->
  <tr><td style="padding:0 6px 26px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
      <td style="font:700 12px ${SANS};letter-spacing:.28em;color:${C.sageDeep};">ALTITUDE</td>
      <td align="right" style="font:400 12px ${SANS};color:${C.soft};">${esc(dateLine)}</td>
    </tr></table>
    <div style="font:400 30px/1.25 ${SERIF};color:${C.ink};margin-top:18px;">${esc(greeting())}.</div>
    <div style="font:400 15px/1.6 ${SANS};color:${C.soft};margin-top:6px;">${esc(gentle(s.pct))}</div>
  </td></tr>

  <!-- Quote -->
  <tr><td style="background:${C.card};border-radius:24px;padding:34px 32px;">
    <div style="width:36px;height:2px;background:${C.sage};border-radius:2px;font-size:0;line-height:0;">&nbsp;</div>
    <div style="font:italic 400 21px/1.6 ${SERIF};color:${C.ink};margin-top:22px;">&ldquo;${esc(quote.text)}&rdquo;</div>
    <div style="font:700 11px ${SANS};letter-spacing:.16em;color:${C.soft};margin-top:18px;">${esc(String(quote.author).toUpperCase())}</div>
  </td></tr>

  <tr><td style="height:16px;font-size:0;line-height:0;">&nbsp;</td></tr>

  <!-- Today -->
  <tr><td style="background:${C.card};border-radius:24px;padding:30px 32px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
      <td style="font:700 11px ${SANS};letter-spacing:.16em;color:${C.soft};">TODAY</td>
      <td align="right" style="font:600 13px ${SANS};color:${C.sageDeep};">${s.habits.done} of ${s.habits.total} good habits</td>
    </tr></table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;background:${C.sageTrack};border-radius:999px;">
      <tr><td style="font-size:0;line-height:0;height:10px;">
        <table role="presentation" width="${Math.max(s.pct, 2)}%" cellspacing="0" cellpadding="0" style="background:${C.sage};border-radius:999px;"><tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr></table>
      </td></tr>
    </table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;">
      ${row('Next exam', exam)}
      ${row('Open tasks', s.openTasks ? `${s.openTasks} to do` : 'All clear')}
      ${row('Milestones', String(s.milestones))}
      ${row('Career roles', String(s.roles), true)}
    </table>
  </td></tr>

  <!-- Call to action -->
  <tr><td align="center" style="padding:34px 0 8px;">
    <a href="${esc(appUrl)}" style="display:inline-block;background:${C.sageDeep};color:#ffffff;font:600 15px ${SANS};text-decoration:none;padding:15px 30px;border-radius:999px;">Open Altitude</a>
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:26px 10px 0;text-align:center;font:400 12px/1.7 ${SANS};color:${C.soft};">
    ${attached ? 'Today your full data file is attached. Keep it somewhere safe.' : 'Your full data file is attached every third day.'}<br>
    Last saved to the cloud: ${esc(lastSave)}
    <div style="margin-top:18px;font:italic 400 13px ${SERIF};color:${C.clay};">Be kind to yourself today.</div>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

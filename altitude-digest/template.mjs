// Dashboard-style HTML email. Inline styles only (email clients ignore <style> blocks reliably).
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const count = (arr) => Array.isArray(arr) ? arr.length : 0;

export function summarise(data) {
  const today = new Date().toISOString().slice(0, 10);
  const goods = (data.habits || []).filter(h => h.type === 'good');
  const doneToday = goods.filter(h => ((data.hlog || {})[today] || {})[h.id] === 'done').length;
  const openTasks = (data.tasks || []).filter(t => t.status !== 'Completed').length;
  const exam = (data.jobs || []).filter(j => j.status === 'Active' && j.examDate && j.examDate >= today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
  const miles = count(data.miles);
  return {
    habits: { done: doneToday, total: goods.length },
    openTasks,
    exam: exam ? { name: exam.name || 'Exam', date: exam.examDate } : null,
    milestones: miles,
    roles: count(data.roles)
  };
}

export function renderEmail({ data, quote, ts, attached, appUrl }) {
  const s = summarise(data);
  const pct = s.habits.total ? Math.round(s.habits.done / s.habits.total * 100) : 0;
  const tile = (label, value, sub, accent) => `
    <td style="width:50%;padding:6px">
      <div style="background:#141826;border:1px solid #242b40;border-radius:18px;padding:16px;border-left:4px solid ${accent}">
        <div style="font:700 11px/1 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8e97b2">${esc(label)}</div>
        <div style="font:800 26px/1.1 Arial,sans-serif;color:#ffffff;margin-top:8px">${esc(value)}</div>
        <div style="font:400 12px/1.4 Arial,sans-serif;color:#8e97b2;margin-top:4px">${esc(sub)}</div>
      </div>
    </td>`;
  const examLine = s.exam ? `${esc(s.exam.name)} · ${esc(s.exam.date)}` : 'No upcoming exam';
  return `<!doctype html><html><body style="margin:0;background:#0b0d14;padding:24px 12px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto">
    <tr><td style="padding:8px 6px 20px">
      <div style="font:800 13px Arial,sans-serif;letter-spacing:.2em;color:#a9b1c7">ALTITUDE</div>
      <div style="font:800 26px/1.2 Arial,sans-serif;color:#ffffff;margin-top:6px">Your day, at a glance</div>
    </td></tr>
    <tr><td style="background:linear-gradient(135deg,#1e1b4b,#312e81);border-radius:22px;padding:22px;border:1px solid #2f3a66">
      <div style="font:700 11px Arial,sans-serif;letter-spacing:.14em;color:#c7d2fe">TODAY'S MOTIVATION</div>
      <div style="font:italic 400 19px/1.45 Georgia,serif;color:#ffffff;margin-top:10px">&ldquo;${esc(quote.text)}&rdquo;</div>
      <div style="font:700 12px Arial,sans-serif;color:#a5b4fc;margin-top:12px">&mdash; ${esc(quote.author)}</div>
    </td></tr>
    <tr><td style="padding-top:10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>${tile('Habits today', `${s.habits.done} / ${s.habits.total}`, `${pct}% of good habits done`, '#10b981')}
          ${tile('Next exam', s.exam ? examLine.split(' · ')[1] : 'None', examLine, '#6366f1')}</tr>
      <tr>${tile('Open tasks', String(s.openTasks), s.openTasks ? 'Still to do' : 'All clear', '#f59e0b')}
          ${tile('Milestones', String(s.milestones), `${s.roles} career role${s.roles === 1 ? '' : 's'} on record`, '#ec4899')}</tr>
    </table></td></tr>
    <tr><td style="padding:18px 6px 0;text-align:center">
      <a href="${esc(appUrl)}" style="display:inline-block;background:#6366f1;color:#ffffff;font:700 14px Arial,sans-serif;text-decoration:none;padding:13px 22px;border-radius:14px">Open Altitude</a>
    </td></tr>
    <tr><td style="padding:18px 6px 0;font:400 12px/1.5 Arial,sans-serif;color:#7d86a3;text-align:center">
      ${attached ? 'Your full data file (altitude-backup.json) is attached. Keep it safe.' : 'Your full data file is attached every third day.'}<br>
      Last cloud save: ${ts ? esc(new Date(ts).toLocaleString('en-IN')) : 'unknown'}
    </td></tr>
  </table></body></html>`;
}

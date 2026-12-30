// Altitude daily digest. Runs on a schedule (GitHub Actions). Node 20+.
// Env: FIREBASE_SERVICE_ACCOUNT (JSON), ALT_UID, TO_EMAIL, RESEND_API_KEY, FROM_EMAIL
import admin from 'firebase-admin';
import { renderEmail } from './template.mjs';

const REQUIRED = ['FIREBASE_SERVICE_ACCOUNT', 'ALT_UID', 'TO_EMAIL', 'RESEND_API_KEY', 'FROM_EMAIL'];
const missing = REQUIRED.filter(k => !process.env[k]);
if (missing.length) throw new Error('Missing GitHub secrets (add them under Settings > Secrets > Actions): ' + missing.join(', '));
const need = k => { if (!process.env[k]) throw new Error('Missing secret: ' + k); return process.env[k]; };
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(need('FIREBASE_SERVICE_ACCOUNT'))) });

async function loadState(uid) {
  const snap = await admin.firestore().doc(`users/${uid}/data/main`).get();
  if (!snap.exists) throw new Error('No cloud data found for this account');
  return { state: snap.get('state'), ts: snap.get('ts') || 0 };
}

async function dailyQuote() {
  try {
    const r = await fetch('https://zenquotes.io/api/random', { signal: AbortSignal.timeout(6000) });
    const [q] = await r.json();
    if (q?.q) return { text: q.q, author: q.a || 'Unknown' };
  } catch (e) {}
  return { text: 'Small steps, repeated daily, become the life you want.', author: 'Altitude' };
}

// Every third day the full data file is attached, so nothing is ever lost.
function isAttachmentDay(now = new Date()) {
  return Math.floor(now.getTime() / 864e5) % 3 === 0;
}

async function send({ subject, html, attachment }) {
  const body = { from: need('FROM_EMAIL'), to: [need('TO_EMAIL')], subject, html };
  if (attachment) body.attachments = [attachment];
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + need('RESEND_API_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ': ' + (await r.text()));
  return r.json();
}

const uid = need('ALT_UID');
const { state, ts } = await loadState(uid);
const data = JSON.parse(state);
const quote = await dailyQuote();
const attach = isAttachmentDay();
const html = renderEmail({ data, quote, ts, attached: attach, appUrl: 'https://harijithks.github.io/altitude/' });
const attachment = attach ? {
  filename: 'altitude-backup.json',
  content: Buffer.from(state).toString('base64'),
  contentType: 'application/json'
} : undefined;
const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const res = await send({ subject: `Altitude · your daily digest, ${date}`, html, attachment });
console.log('sent', res.id, attach ? '(with data file)' : '');

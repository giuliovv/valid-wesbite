// Contact form handler. Deliberately small and defensive: it is public, so every cheap check runs before anything that costs money.
// Order: size and shape -> origin -> honeypot and timing -> global daily cap -> per-visitor cap -> store + email.
import { DynamoDBClient, UpdateItemCommand, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { createHash } from 'node:crypto';

const ddb = new DynamoDBClient({}), ses = new SESv2Client({});
const { TABLE, FROM, TO, DAILY_CAP = '25', IP_HOURLY_CAP = '3', IP_DAILY_CAP = '5' } = process.env;
const ORIGINS = new Set(['https://valid.company', 'https://www.valid.company']);
const reply = (status, body) => ({ statusCode: status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/[\r\n\t]+/g, ' ');

// Counts one event; true while still within the limit. ADD is atomic, the row expires on its own (TTL), so nothing accumulates.
async function within(key, limit, ttlSeconds) {
  const r = await ddb.send(new UpdateItemCommand({
    TableName: TABLE, Key: { pk: { S: key } }, UpdateExpression: 'ADD hits :one SET #t = if_not_exists(#t, :ttl)',
    ExpressionAttributeNames: { '#t': 'ttl' }, ExpressionAttributeValues: { ':one': { N: '1' }, ':ttl': { N: String(Math.floor(Date.now() / 1000) + ttlSeconds) } }, ReturnValues: 'UPDATED_NEW',
  }));
  return Number(r.Attributes.hits.N) <= limit;
}

export const handler = async (event) => {
  const h = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : (event.body || '');
  if (raw.length > 12000) return reply(413, { ok: false, error: 'too_large' });
  const origin = h.origin || (h.referer ? new URL(h.referer).origin : '');
  if (!ORIGINS.has(origin)) return reply(403, { ok: false, error: 'forbidden' });
  let d; try { d = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'bad_json' }); }
  if (typeof d !== 'object' || !d) return reply(400, { ok: false, error: 'bad_json' });

  // Bots fill every field and post instantly: pretend success, send nothing, spend nothing.
  if (clean(d.website, 50) || (Number(d.t) && Date.now() - Number(d.t) < 3000)) return reply(200, { ok: true });

  const name = oneLine(d.name, 100), email = oneLine(d.email, 254), company = oneLine(d.company, 150), message = clean(d.message, 2000), lang = d.lang === 'it' ? 'it' : 'en';
  if (!name || !message || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) return reply(400, { ok: false, error: 'invalid' });

  const OPS = { assembly: 'Assembly', handling: 'Handling and moving parts', loading: 'Loading machines', quality: 'Quality control', packing: 'Packing and palletising', other: 'Other' };
  const x = d.extra && typeof d.extra === 'object' ? d.extra : {};
  const extra = {
    ops: (Array.isArray(x.ops) ? x.ops : []).filter(k => k in OPS).map(k => OPS[k]).join(', '), improve: clean(x.improve, 800), staff: oneLine(x.staff, 200),
    tried: clean(x.tried, 800), parts: clean(x.parts, 800), idle: clean(x.idle, 800), visit: ['yes', 'maybe', 'no'].includes(x.visit) ? x.visit : '',
  };
  const details = [['Manual operations', extra.ops], ['First thing to improve', extra.improve], ['People and shifts', extra.staff], ['Tried to automate', extra.tried], ['Parts handled', extra.parts], ['Idle robots or cells', extra.idle], ['Plant visit possible', extra.visit]]
    .filter(([, v]) => v).map(([k, v]) => `${k}:\n${v}`).join('\n\n');

  const path = d.path === 'questionnaire' ? 'Questionnaire' : 'Talk to the team';
  const day = new Date().toISOString().slice(0, 10), hour = new Date().toISOString().slice(0, 13);
  const xff = (h['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  const ip = xff.length ? xff[xff.length - 1] : (event.requestContext?.http?.sourceIp || 'unknown');   // CloudFront appends the real viewer address last
  const who = createHash('sha256').update(ip).digest('hex').slice(0, 16);                              // never stores the address itself
  try {
    if (!(await within(`day#${day}`, Number(DAILY_CAP), 2 * 86400))) return reply(429, { ok: false, error: 'busy' });
    if (!(await within(`ip#${who}#${hour}`, Number(IP_HOURLY_CAP), 2 * 3600)) || !(await within(`ipd#${who}#${day}`, Number(IP_DAILY_CAP), 2 * 86400))) return reply(429, { ok: false, error: 'busy' });
    const id = `msg#${Date.now()}#${who}`;
    await ddb.send(new PutItemCommand({ TableName: TABLE, Item: { pk: { S: id }, name: { S: name }, email: { S: email }, company: { S: company }, message: { S: message }, extra: { S: JSON.stringify(extra) }, lang: { S: lang }, ttl: { N: String(Math.floor(Date.now() / 1000) + 60 * 86400) } } }));   // kept 60 days as a safety copy
    // One email per recipient: an address that is not verified yet (SES sandbox) must not stop the others. Fails only if nobody could be reached.
    const content = { Simple: { Subject: { Data: `valid.company [${path}]: ${name}${company ? ` (${company})` : ''}` }, Body: { Text: { Data: `New enquiry from the website\n\nName: ${name}\nEmail: ${email}\nCompany: ${company || '-'}\nRequest: ${path}\nLanguage: ${lang}\n\n${message}\n${details ? `\n--- Plant details (optional answers) ---\n\n${details}\n` : ''}` } } } };
    const sent = await Promise.allSettled(TO.split(',').map(to => ses.send(new SendEmailCommand({ FromEmailAddress: FROM, Destination: { ToAddresses: [to] }, ReplyToAddresses: [email], Content: content }))));
    sent.filter(r => r.status === 'rejected').forEach(r => console.error('recipient failed', r.reason?.name, String(r.reason?.message).slice(0, 120)));
    if (!sent.some(r => r.status === 'fulfilled')) throw new Error('no recipient reachable');
  } catch (error) {
    console.error('contact failed', error?.name, String(error?.message).slice(0, 200));   // no personal data in the logs
    return reply(502, { ok: false, error: 'unavailable' });
  }
  return reply(200, { ok: true });
};

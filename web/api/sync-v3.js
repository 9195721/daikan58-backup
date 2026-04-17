// Cloud Sync API v3 - 全新端点，强制重新编译
const COS = require('cos-nodejs-sdk-v5');

const cos = new COS({
  SecretId: process.env.COS_SECRET_ID || 'YOUR_SECRET_ID',
  SecretKey: process.env.COS_SECRET_KEY || 'YOUR_SECRET_KEY',
});

const BUCKET = process.env.COS_BUCKET || 'lee2111-1419902782';
const REGION = process.env.COS_REGION || 'ap-beijing';

function upload(key, buffer, ctype) {
  return new Promise((resolve, reject) => {
    cos.putObject({ Bucket: BUCKET, Region: REGION, Key: key, Body: buffer, ContentType: ctype },
      (e, r) => { if (e) reject(e); else resolve(r); });
  });
}

module.exports = async function (req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ e: 'NOT_POST' });

  const b = req.body || {};
  if (b.type && b.data !== undefined) {
    const fn = b.type + '.json';
    await upload(fn, Buffer.from(JSON.stringify(b.data, null, 2)), 'application/json');
    return res.json({ ok: true, f: fn });
  }
  if (b.fn && b.dt) {
    const ext = (b.fn.split('.').pop() || 'jpg').toLowerCase();
    const key = `property-images/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
    await upload(key, Buffer.from(b.dt, 'base64'), `image/${ext==='jpg'?'jpeg':ext}`);
    return res.json({ ok: true, u: `https://${BUCKET}.cos.${REGION}.myqcloud.com/${key}` });
  }
  return res.json({ e: 'BAD', body: typeof b });
};

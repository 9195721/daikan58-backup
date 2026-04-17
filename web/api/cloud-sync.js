// Cloud Sync API - 直接读取原始请求流
const COS = require('cos-nodejs-sdk-v5');

const cos = new COS({
  SecretId: process.env.COS_SECRET_ID || 'YOUR_SECRET_ID',
  SecretKey: process.env.COS_SECRET_KEY || 'YOUR_SECRET_KEY',
});

const BUCKET = process.env.COS_BUCKET || 'lee2111-1419902782';
const REGION = process.env.COS_REGION || 'ap-beijing';

function uploadFile(key, buffer, contentType) {
  return new Promise((resolve, reject) => {
    cos.putObject({
      Bucket: BUCKET,
      Region: REGION,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'NOT_ALLOWED' });
  }

  try {
    const body = req.body || {};

    if (body.type && body.data !== undefined) {
      const filename = `${body.type}.json`;
      const content = JSON.stringify(body.data, null, 2);
      await uploadFile(filename, Buffer.from(content), 'application/json');
      return res.status(200).json({ success: true, file: filename });
    }

    if (body.filename && body.imageData) {
      const ts = Date.now();
      const ext = (body.filename.split('.').pop() || 'jpg').toLowerCase();
      const key = `property-images/${ts}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      await uploadFile(key, Buffer.from(body.imageData, 'base64'), `image/${ext === 'jpg' ? 'jpeg' : ext}`);
      return res.status(200).json({ success: true, fileUrl: `https://${BUCKET}.cos.${REGION}.myqcloud.com/${key}` });
    }

    return res.status(400).json({ error: 'MISSING_PARAMS' });
  } catch (err) {
    console.error('Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// Trạm trung chuyển (relay) gọi giùm Gemini — chạy ở Mỹ (Vercel, region iad1) để Google không
// báo "User location is not supported". Worker Cloudflare của bạn gọi tới URL của trạm này
// (vd https://ten-du-an-cua-ban.vercel.app/api/gemini?model=...) thay vì gọi thẳng Google.
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-goog-api-key');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: { message: 'Chỉ nhận POST.' } });

  const model = String(req.query.model || '');
  const apiKey = req.headers['x-goog-api-key'];
  if (!model || !/^[a-z0-9.\-]{3,60}$/i.test(model)) return res.status(400).json({ error: { message: 'Tên model không hợp lệ.' } });
  if (!apiKey) return res.status(400).json({ error: { message: 'Thiếu x-goog-api-key.' } });

  try {
    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': String(apiKey) }, body: JSON.stringify(req.body) }
    );
    const text = await r.text();
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: { message: 'Relay không gọi được Gemini: ' + e.message } });
  }
};

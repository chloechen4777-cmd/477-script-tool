export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { settings, messages, temperature = 0.7 } = req.body || {};

  const baseUrl = (settings?.url || process.env.API_BASE_URL || '').replace(/\/$/, '');
  const apiKey = settings?.key || process.env.API_KEY;
  const model = settings?.model || process.env.API_MODEL || 'gpt-4o';

  if (!baseUrl) {
    return res.status(400).json({ error: 'API Base URL is required' });
  }
  if (!apiKey) {
    return res.status(400).json({ error: 'API Key is required' });
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        stream: false,
        max_tokens: 8000,
      }),
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(502).json({ error: `Upstream request failed: ${error.message}` });
  }
}

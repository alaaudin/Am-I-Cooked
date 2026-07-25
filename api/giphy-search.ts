import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const query = (req.query.q as string) || 'funny crisis';
  const apiKey = process.env.GIPHY_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "GIPHY API Key is not configured on the server." });
  }

  try {
    const params = new URLSearchParams({
      api_key: apiKey,
      q: query,
      limit: '1',
      rating: 'pg-13',
      lang: 'en'
    });
    
    const response = await fetch(`https://api.giphy.com/v1/gifs/search?${params.toString()}`);
    
    if (!response.ok) {
      throw new Error(`GIPHY API returned status ${response.status}`);
    }

    const data = await response.json();

    if (data.data && data.data.length > 0) {
      // Return the direct downsized image URL which ignores iframe policies
      const gifUrl = data.data[0].images.downsized_medium.url;
      return res.status(200).json({ gifUrl });
    } else {
      return res.status(404).json({ error: "No matching GIF found" });
    }
  } catch (error) {
    console.error("Giphy API Proxy Error:", error);
    return res.status(500).json({ error: "Failed to fetch from Giphy" });
  }
}

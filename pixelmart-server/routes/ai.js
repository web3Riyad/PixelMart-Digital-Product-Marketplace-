import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';

const router = Router();

function fallbackRankProducts(products, rawQuery, limit = 6) {
  const query = String(rawQuery || '').toLowerCase();
  const words = query
    .replace(/[^a-z0-9\s.$]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !['under', 'for', 'the', 'and', 'with', 'need', 'want', 'build', 'building', 'me', 'some', 'find'].includes(w));

  // Detect optional "under $50" / "below 40" budget
  const budgetMatch = query.match(/(?:under|below|max|<=?)\s*\$?(\d+(?:\.\d+)?)/i);
  const maxBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  const scored = products
    .filter((p) => {
      if (maxBudget === null) return true;
      const effectivePrice = p.discountPrice ?? p.price;
      return Number(effectivePrice) <= maxBudget;
    })
    .map((p) => {
      const haystack = [
        p.name,
        p.category,
        p.shortDescription,
        p.fullDescription,
        p.fileType,
        ...(p.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      for (const word of words) {
        if (haystack.includes(word)) score += 3;
      }
      score += Number(p.rating || 0) * 0.4;
      score += Math.min(Number(p.totalSales || 0) / 50, 2);
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.product);
}

router.post('/api/ai/recommend', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const limit = Math.min(Math.max(Number(req.body?.limit) || 6, 1), 6);

    if (!query) {
      return res.status(400).json({ error: 'Please describe what digital product you are looking for.' });
    }

    const db = await getDb();
    const approvedProducts = await db
      .collection('products')
      .find({ status: 'approved' })
      .sort({ totalSales: -1, rating: -1 })
      .toArray();

    if (approvedProducts.length === 0) {
      return res.json({
        products: [],
        reason: 'No approved products are currently available in the catalog.',
        source: 'fallback',
      });
    }

    const productById = new Map(approvedProducts.map((p) => [p._id.toString(), p]));
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const catalogSnapshot = approvedProducts.map((p) => ({
          id: p._id.toString(),
          name: p.name,
          category: p.category,
          price: p.discountPrice ?? p.price,
          fileType: p.fileType,
          tags: (p.tags || []).slice(0, 5),
          rating: p.rating,
          sales: p.totalSales,
        }));

        const prompt = [
          'You are PixelMart AI, a helpful digital product recommendation assistant.',
          `User request: "${query}"`,
          `Choose up to ${limit} BEST matching product IDs strictly from the catalog below.`,
          'If the user specifies a budget (like "under $50"), respect the product price field.',
          'Return ONLY valid JSON with this exact shape: {"productIds":["id1","id2"],"reason":"1-2 concise sentences explaining why these match the user request."}',
          `Catalog JSON: ${JSON.stringify(catalogSnapshot)}`,
        ].join('\n');

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3,
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = JSON.parse(rawText);
          const matchedProducts = (Array.isArray(parsed.productIds) ? parsed.productIds : [])
            .map((id) => productById.get(String(id)))
            .filter(Boolean)
            .slice(0, limit);

          if (matchedProducts.length > 0) {
            return res.json({
              products: matchedProducts,
              reason:
                typeof parsed.reason === 'string' && parsed.reason.trim()
                  ? parsed.reason.trim()
                  : `Top ${matchedProducts.length} products matched for "${query}".`,
              source: 'gemini',
            });
          }
        } else {
          console.warn('Gemini API non-OK status:', geminiRes.status);
        }
      } catch (aiErr) {
        console.warn('Gemini API failed, falling back to smart catalog match:', aiErr?.message);
      }
    }

    // Graceful fallback when GEMINI_API_KEY is missing or API is temporarily unavailable
    const fallbackProducts = fallbackRankProducts(approvedProducts, query, limit);
    return res.json({
      products: fallbackProducts,
      reason: `Matched ${fallbackProducts.length} top-rated approved products from the catalog for "${query}".`,
      source: 'fallback',
    });
  } catch (err) {
    console.error('Error in AI recommend:', err);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Similar recommended products for Product Details page
router.get('/api/products/:id/similar', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const idFilters = [{ _id: id }, { slug: id }];
    if (ObjectId.isValid(id)) idFilters.push({ _id: new ObjectId(id) });

    const target = await db.collection('products').findOne({ $or: idFilters });
    if (!target) {
      return res.json({ products: [] });
    }

    const candidates = await db
      .collection('products')
      .find({ status: 'approved', _id: { $ne: target._id } })
      .toArray();

    const targetTags = new Set((target.tags || []).map((t) => String(t).toLowerCase()));
    const ranked = candidates
      .map((p) => {
        let score = p.category === target.category ? 5 : 0;
        for (const tag of p.tags || []) {
          if (targetTags.has(String(tag).toLowerCase())) score += 2;
        }
        score += Number(p.rating || 0) * 0.3;
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.product);

    res.json({ products: ranked });
  } catch (err) {
    console.error('Error fetching similar products:', err);
    res.status(500).json({ error: 'Failed to load similar products' });
  }
});

export default router;

import { requireAdmin } from '../_lib/requireAdmin';
import { GoogleGenAI } from '@google/genai';

type ProductContext = {
  id: string; title: string; author: string; slug: string; category?: string;
  normal_price: number; sale_price?: number | null; short_description?: string;
  product_url?: string; is_best_seller?: boolean;
};

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function priceFor(product: ProductContext): string {
  return product.sale_price !== null && product.sale_price !== undefined
    ? `${product.sale_price} € (au lieu de ${product.normal_price} €)`
    : `${product.normal_price} €`;
}

function fallbackMessages(name: string, magnetTitle: string, product: ProductContext | null) {
  const j1 = `Bonjour ${name} ! 🎧

J'espère que vous avez pu découvrir « ${magnetTitle} ».

Pour tirer une vraie valeur de cette ressource, choisissez une seule idée qui vous parle et transformez-la en une petite action concrète aujourd'hui.

Quel point aimeriez-vous approfondir en priorité ? 💡`;
  const j2 = `Bonjour ${name},

Une idée mérite souvent d'être testée plutôt que simplement lue. Face à un objectif important, prenez un moment pour identifier l'habitude ou la décision qui vous ferait avancer le plus.

C'est justement le type de réflexion que propose « ${magnetTitle} ».

Quelle serait, selon vous, la première chose à faire évoluer ? ✨`;
  const url = product?.product_url || (product ? `/produits/${product.slug}` : '');
  const j3 = product
    ? `${name}, pour approfondir le sujet de votre ressource, je vous recommande « ${product.title} » de ${product.author}.

Ce livre audio explore cette thématique plus en détail. Il est proposé à ${priceFor(product)}.

Découvrez sa fiche : ${url}

Souhaitez-vous en savoir plus ? 🎧📚`
    : '';
  return { j1, j2, j3 };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
  }

  if (!(await requireAdmin(req, res))) return;

  try {
    const body = req.body || {};
    const name = text(body.first_name, 'Cher lecteur').slice(0, 80);
    const magnet = body.lead_magnet_context || null;
    const magnetTitle = text(magnet?.title || body.lead_magnet_title, 'notre ressource offerte').slice(0, 180);
    const step = ['J1', 'J2', 'J3', 'all'].includes(body.step) ? body.step : 'all';
    const products: ProductContext[] = Array.isArray(body.products_context)
      ? body.products_context.slice(0, 30).filter((p: any) => p && p.is_active !== false && text(p.title) && text(p.author) && text(p.slug)).map((p: any) => ({
          id: text(p.id, '').slice(0, 128), title: text(p.title).slice(0, 160),
          author: text(p.author).slice(0, 120), slug: text(p.slug).slice(0, 120),
          category: text(p.category).slice(0, 100),
          normal_price: Number.isFinite(Number(p.normal_price)) ? Number(p.normal_price) : 0,
          sale_price: p.sale_price == null ? null : (Number.isFinite(Number(p.sale_price)) ? Number(p.sale_price) : null),
          short_description: text(p.short_description).slice(0, 500),
          product_url: text(p.product_url).slice(0, 500), is_best_seller: Boolean(p.is_best_seller),
        }))
      : [];

    let recommended: ProductContext | null = products[0] || null;
    if (magnet && products.length) {
      const magnetWords = `${magnetTitle} ${text(magnet.description).slice(0, 1000)} ${text(magnet.topic).slice(0, 200)} ${Array.isArray(magnet.benefits) ? magnet.benefits.slice(0, 6).map((item: unknown) => text(item).slice(0, 160)).join(' ') : text(magnet.benefits).slice(0, 800)}`.toLowerCase();
      const match = products.find((p) => {
        const haystack = `${p.title} ${p.category || ''} ${p.short_description || ''}`.toLowerCase();
        return (
          ((magnetWords.includes('financ') || magnetWords.includes('libert')) && (haystack.includes('financ') || haystack.includes('libert'))) ||
          ((magnetWords.includes('mindset') || magnetWords.includes('mental')) && (haystack.includes('mindset') || haystack.includes('pouvoir'))) ||
          ((magnetWords.includes('vente') || magnetWords.includes('marketing')) && (haystack.includes('vente') || haystack.includes('marketing') || haystack.includes('business'))) ||
          ((magnetWords.includes('trading') || magnetWords.includes('bourse')) && (haystack.includes('trading') || haystack.includes('bourse')))
        );
      });
      if (match) recommended = match;
    }

    if ((step === 'J3' || step === 'all') && !recommended) {
      return res.status(409).json({ error: 'Aucun livre actif n’est disponible dans le catalogue. Ajoutez ou activez un livre avant de générer J3.' });
    }

    const fallback = fallbackMessages(name, magnetTitle, recommended);
    const productUrl = recommended
      ? new URL(`/produits/${encodeURIComponent(recommended.slug)}`, 'https://vision-books.vercel.app').toString()
      : '';
    const price = recommended ? priceFor(recommended) : '';
    const whatsappNumber = text(body.whatsapp_number, 'non renseigné');
    let generated: { j1?: string; j2?: string; j3?: string } = {};
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY || '';

    if (apiKey) {
      const prompt = `Tu es le conseiller éditorial et relation client de VISION BOOKS. Rédige des messages WhatsApp en français soigné, humains, concis, sans promesse exagérée ni fait inventé. Utilise 1 à 3 emojis par message.

Prospect : ${name}
Ressource réellement téléchargée : ${magnetTitle}
Description : ${text(magnet?.description, 'Non fournie').slice(0, 1000)}
Bénéfices : ${Array.isArray(magnet?.benefits) ? magnet.benefits.slice(0, 6).map((item: unknown) => text(item).slice(0, 160)).join(', ') : text(magnet?.benefits, 'Non fournis').slice(0, 800)}
Numéro WhatsApp officiel : ${whatsappNumber}

Livre réel du catalogue pour J3 :
${recommended ? `Titre : ${recommended.title}\\nAuteur : ${recommended.author}\\nPrix : ${price}\\nDescription : ${text(recommended.short_description, 'Non fournie')}\\nLien exact : ${productUrl}` : 'Aucun livre disponible.'}

J1 : rappelle la ressource, apporte un conseil concret lié à son sujet, sans vente ni lien produit, termine par une question.
J2 : propose une mise en situation crédible liée au sujet, sans anecdote inventée présentée comme un fait réel, sans vente directe, termine par une question.
J3 : présente le livre réel ci-dessus, explique le lien avec la ressource gratuite, mentionne exactement le prix et insère le lien exact dans le message.
${step === 'J1' ? 'Ne renseigne que j1.' : step === 'J2' ? 'Ne renseigne que j2.' : step === 'J3' ? 'Ne renseigne que j3.' : 'Renseigne j1, j2 et j3.'}
Réponds uniquement en JSON : { "j1": "...", "j2": "...", "j3": "..." }.`;

      const ai = new GoogleGenAI({ apiKey });
      for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
        try {
          const response = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json', temperature: 0.7 } });
          if (response.text) {
            const parsed = JSON.parse(response.text.trim());
            if (typeof parsed.j1 === 'string' || typeof parsed.j2 === 'string' || typeof parsed.j3 === 'string') { generated = parsed; break; }
          }
        } catch (error) { console.warn('[generate-sequence] Gemini model failed; trying fallback:', model, error); }
      }
    }

    const generatedAt = new Date().toISOString();
    const j1 = step === 'J2' || step === 'J3' ? '' : text(generated.j1, fallback.j1);
    const j2 = step === 'J1' || step === 'J3' ? '' : text(generated.j2, fallback.j2);
    const j3 = step === 'J1' || step === 'J2' ? '' : text(generated.j3, fallback.j3);

    return res.status(200).json({
      success: true, j1, j2, j3,
      recommendedProduct: recommended ? {
        id: recommended.id, title: recommended.title, author: recommended.author,
        slug: recommended.slug, product_url: productUrl, price,
      } : null,
      generated_at: generatedAt,
    });
  } catch (error: any) {
    console.error('[api/leads/generate-sequence] Error:', error);
    return res.status(500).json({ error: 'La génération de la séquence a échoué. Réessayez.' });
  }
}

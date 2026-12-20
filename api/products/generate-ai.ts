import { requireAdmin } from '../_lib/requireAdmin';
import { GoogleGenAI } from '@google/genai';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Utilisez POST.' }); }
  if (!(await requireAdmin(req, res))) return;

  try {
    const b = req.body || {};
    const title = String(b.title || '').trim(), author = String(b.author || '').trim();
    const category = String(b.category || 'Business & Entrepreneuriat').trim();
    const bonus = String(b.bonus || '').trim();
    const cats = Array.isArray(b.existing_categories) ? b.existing_categories.filter((c: any) => c && c.name && c.slug) : [];
    if (!title || !author) return res.status(400).json({ error: 'Le titre et le nom de l’auteur sont obligatoires.' });
    const catList = cats.length ? cats.map((c: any) => '- ' + c.name + ' (slug: ' + c.slug + ')').join('\n') : 'Business & Entrepreneuriat; Finance & Investissement; Mindset & Leadership; Productivité & Organisation';
    const prompt = 'Tu es le concepteur-rédacteur premium de VISION BOOKS. Rédige une fiche française spécifique au sujet du livre, sans inventer de faits, citations, chapitres ou résultats garantis.\nTitre: ' + title + '\nAuteur: ' + author + '\nCatégorie: ' + category + '\nBonus confirmé: ' + (bonus || 'aucun') + '\nCatégories: ' + catList + '\nRéponds uniquement en JSON: {"full_description":"2 paragraphes spécifiques","key_points":["bénéfice 1","bénéfice 2","bénéfice 3"],"bonus_presentation":"présentation du bonus ou vide","short_description":"1-2 phrases","cta_text":"appel à l’action","suggested_category":{"is_new":false,"name":"catégorie","slug":"slug","rationale":"raison","new_category_details":{"name":"","slug":"","icon":"📚","description":""}}}. Choisis une catégorie existante si possible.';
    let data: any = null;
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY;
    if (key) {
      const ai = new GoogleGenAI({ apiKey: key });
      for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
        try {
          const out = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json', temperature: 0.65 } });
          if (out.text) { const parsed = JSON.parse(out.text.trim()); if (parsed.full_description && parsed.short_description) { data = parsed; break; } }
        } catch (e) { console.warn('Product AI model failed', model, e); }
      }
    }
    const fallbackCat = cats[0] || { name: category, slug: category.toLowerCase().replace(/[^a-z0-9]+/g, '-') };
    if (!data) data = {
      full_description: '« ' + title + ' » de ' + author + ' aborde le thème ' + category + '. Cette ressource audio permet d’explorer les notions associées à ce sujet et de retenir les idées pertinentes pour votre situation.\n\nConfrontez les enseignements à votre expérience et transformez les pistes utiles en actions réalistes.',
      key_points: ['Identifier les idées essentielles liées au thème.', 'Organiser les enseignements en pistes d’action.', 'Évaluer leur pertinence au regard de ses objectifs.'],
      bonus_presentation: bonus ? 'Bonus inclus : ' + bonus : '',
      short_description: 'Explorez « ' + title + ' » de ' + author + ' et approfondissez le thème ' + category + '.',
      cta_text: 'Découvrir « ' + title + ' » sur WhatsApp',
      suggested_category: { is_new: false, name: fallbackCat.name, slug: fallbackCat.slug, rationale: 'Catégorie proposée à confirmer.' }
    };
    const points = Array.isArray(data.key_points) ? data.key_points.map((x: any) => String(x).trim()).filter(Boolean).slice(0, 3) : [];
    while (points.length < 3) points.push('Approfondir les notions essentielles de « ' + title + ' ».');
    return res.status(200).json({ success: true, data: {
      full_description: String(data.full_description || '').trim(), key_points: points,
      bonus_presentation: String(data.bonus_presentation || '').trim(), short_description: String(data.short_description || '').trim(),
      cta_text: String(data.cta_text || 'Découvrir « ' + title + ' » sur WhatsApp').trim(),
      suggested_category: data.suggested_category || { is_new: false, name: fallbackCat.name, slug: fallbackCat.slug, rationale: 'Catégorie proposée.' }
    }});
  } catch (e) { console.error('Product AI endpoint failed', e); return res.status(500).json({ error: 'La génération de la fiche produit a échoué.' }); }
}

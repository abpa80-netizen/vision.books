import { requireAdmin } from '../_lib/requireAdmin';
import { GoogleGenAI } from '@google/genai';

const FIELDS = ['title','subtitle','hook','description','benefits','key_points','visitor_content','short_pitch','cta_text','share_caption','social_post','landing_text','curiosity_hook'];

function fallback(title: string, topic: string, audience: string) {
  const label = title || 'Guide pratique : ' + topic;
  return {
    title: label, subtitle: 'Des repères concrets pour progresser sur ' + topic,
    hook: 'Vous souhaitez avancer sur ' + topic + ' sans vous disperser ? Clarifiez vos priorités.',
    description: 'Cette ressource s’adresse à ' + audience + '. Elle propose une première approche structurée de ' + topic + ' et des pistes pour organiser vos prochaines étapes.\n\nUtilisez ce guide comme point de départ et retenez les actions adaptées à votre situation.',
    benefits: ['Comprendre les notions essentielles du sujet.','Repérer les priorités et les erreurs à éviter.','Identifier des actions réalistes à mettre en place.'],
    key_points: ['Les notions fondamentales de ' + topic + '.','Des pistes pratiques adaptées à la thématique.','Une démarche pour passer de la réflexion à l’action.'],
    visitor_content: 'Un guide de découverte consacré à ' + topic + ', avec des repères et des pistes d’application.',
    short_pitch: 'Une ressource pratique pour mieux comprendre ' + topic + ' et définir vos prochaines actions.',
    cta_text: 'Recevoir ma ressource gratuite',
    share_caption: 'Une ressource gratuite pour approfondir ' + topic + '.',
    social_post: '🎁 Découvrez notre ressource gratuite consacrée à ' + topic + '.\n\nDes repères utiles pour comprendre le sujet et avancer à votre rythme.\n\n👉 Accédez à la ressource : [LIEN À AJOUTER]',
    landing_text: 'Vous souhaitez mieux comprendre ' + topic + ' ? Cette ressource gratuite vous aide à poser les bases, identifier les points importants et envisager des actions adaptées. Renseignez vos coordonnées pour recevoir votre accès.',
    curiosity_hook: 'Quelle première étape peut réellement faire la différence sur ' + topic + ' ?'
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Utilisez POST.' }); }
  if (!(await requireAdmin(req, res))) return;

  try {
    const b = req.body || {};
    const title = String(b.title || '').trim(), topic = String(b.topic || b.title || '').trim();
    const audience = String(b.target_audience || 'Entrepreneurs et professionnels').trim();
    const raw = String(b.raw_content || '').trim(), field = String(b.field_to_regenerate || '').trim();
    if (!title && !topic) return res.status(400).json({ error: 'Veuillez renseigner un titre ou un sujet.' });
    if (field && !FIELDS.includes(field)) return res.status(400).json({ error: 'Champ à régénérer non autorisé.' });
    const prompt = 'Tu es directeur marketing de VISION BOOKS. Rédige en français un contenu utile et crédible pour une ressource gratuite. N’invente ni statistiques, témoignages, résultats garantis, ni contenu non fourni. Titre: ' + (title || topic) + '. Sujet: ' + topic + '. Public: ' + audience + '. Notes réelles: ' + (raw || 'aucune').slice(0, 12000) + '. ' + (field ? 'Régénère uniquement le champ ' + field + ' avec le contexte existant: ' + JSON.stringify(b.existing_values || {}) + '. Retourne uniquement un objet JSON contenant la propriété ' + field + ' et sa nouvelle valeur.' : 'Génère tous les champs. Retourne uniquement JSON avec ces 13 champs: title, subtitle, hook, description, benefits (3 éléments), key_points (3 éléments), visitor_content, short_pitch, cta_text, share_caption, social_post (avec [LIEN À AJOUTER]), landing_text, curiosity_hook.');
    const base = fallback(title, topic, audience);
    let generated: any = null;
    const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY;
    if (key) {
      const ai = new GoogleGenAI({ apiKey: key });
      for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
        try {
          const out = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json', temperature: 0.7 } });
          if (out.text) { const parsed = JSON.parse(out.text.trim()); const valid = field ? Object.prototype.hasOwnProperty.call(parsed, field) : Boolean(parsed.title && parsed.description && parsed.cta_text); if (valid) { generated = parsed; break; } }
        } catch (e) { console.warn('Lead magnet AI model failed', model, e); }
      }
    }
    const data: any = { ...base, ...(generated || {}) };
    if (field) {
      const existing = b.existing_values && typeof b.existing_values === 'object' ? b.existing_values : {};
      return res.status(200).json({ success: true, data: { ...existing, [field]: data[field] } });
    }
    return res.status(200).json({ success: true, data });
  } catch (e) { console.error('Lead magnet AI endpoint failed', e); return res.status(500).json({ error: 'La génération de la ressource a échoué.' }); }
}

import React, { useState } from 'react';
import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Comment commander un livre audio ?',
    answer: 'Sur la fiche du livre, cliquez sur le bouton de commande WhatsApp. Un message prérempli vous permet de préciser le titre choisi. Notre équipe vous communique ensuite les modalités de commande et de règlement.',
  },
  {
    question: 'Comment le livre audio est-il livré ?',
    answer: 'Les modalités et le format de livraison sont confirmés lors de votre échange WhatsApp. Les informations propres à chaque ouvrage sont également indiquées sur sa fiche.',
  },
  {
    question: 'Puis-je écouter mon livre sans connexion Internet ?',
    answer: 'Si votre commande comprend un fichier audio téléchargeable, vous pourrez l’enregistrer sur votre appareil et l’écouter hors connexion.',
  },
  {
    question: 'Quels moyens de paiement sont disponibles ?',
    answer: 'Le règlement est organisé directement avec l’équipe sur WhatsApp. Les moyens disponibles et les instructions vous sont communiqués pendant cet échange.',
  },
  {
    question: 'Les bonus sont-ils inclus avec chaque livre ?',
    answer: 'Les éventuels bonus sont précisés sur la fiche de chaque ouvrage. Consultez sa présentation ou demandez confirmation à notre équipe avant de commander.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const { settings } = useApp();

  const toggle = (idx: number) => {
    setOpenIndex((curr) => (curr === idx ? null : idx));
  };

  return (
    <section id="faq" className="relative overflow-hidden border-b border-white/[0.06] bg-[#0b0b0b] py-24 sm:py-28">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-500/[0.055] blur-3xl" /><div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-400">
            <HelpCircle className="h-3.5 w-3.5 text-amber-400" />
            <span>Questions Fréquentes</span>
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Tout Ce Que Vous Devez Savoir
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-neutral-400">
            Des réponses claires et immédiates pour commander vos livres audio en toute sérénité.
          </p>
        </div>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] transition-colors hover:border-amber-500/25 hover:bg-white/[0.04]"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="flex w-full items-center justify-between p-5 sm:p-6 text-left"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-white pr-4">
                    {item.question}
                  </span>
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-neutral-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 bg-amber-500/20 text-amber-400' : ''
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-neutral-800/60 px-5 pb-5 pt-3 sm:px-6 sm:pb-6 text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/[0.07] to-transparent p-6 text-center sm:flex sm:items-center sm:justify-between sm:text-left">
          <div>
            <h4 className="font-display text-sm font-bold text-white">
              Vous avez une question spécifique ?
            </h4>
            <p className="mt-1 text-xs text-neutral-400">
              Notre équipe peut répondre à vos questions avant votre commande.
            </p>
          </div>
          <a
            href={`https://wa.me/${(settings?.whatsapp_number || '22990000000').replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Bonjour VISION BOOKS, j\'ai une question avant de commander un livre audio.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400 transition-colors sm:mt-0"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Discuter sur WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
};

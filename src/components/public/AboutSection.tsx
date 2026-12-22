import React from 'react';
import { Target, Mic2, Zap, Clock, BookOpen, ChevronDown } from 'lucide-react';
export const AboutSection: React.FC = () => {
 const [expanded,setExpanded]=React.useState(false);
 const pillars=[
  {icon:Target,title:'Une sélection exigeante',description:'Nous privilégions des ouvrages choisis pour la qualité de leurs idées, leur pertinence et leur utilité dans la vie professionnelle et personnelle.'},
  {icon:Mic2,title:'Une expérience audio immersive',description:'Une narration pensée pour rendre les concepts agréables à suivre, clairs à comprendre et faciles à retenir, où que vous soyez.'},
  {icon:Zap,title:'Des idées à mettre en pratique',description:'Les enseignements et les idées clés vous aident à passer de l’inspiration à des actions concrètes dans vos projets.'},
  {icon:Clock,title:'Apprendre à votre rythme',description:'Profitez de vos trajets, de vos pauses ou de vos moments libres pour enrichir vos connaissances sans interrompre votre journée.'}
 ];
 return <section id="a-propos" className="border-b border-neutral-800 bg-neutral-900/40 py-12 sm:py-16"><div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
 <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-500">Notre vision</div>
 <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">Pourquoi choisir VISION BOOKS ?</h2>
 <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-neutral-400">Une bibliothèque audio conçue pour nourrir vos idées, développer vos compétences et accompagner vos ambitions.</p>
 <button type="button" aria-expanded={expanded} aria-controls="vision-details" onClick={()=>setExpanded(v=>!v)} className="mt-7 inline-flex items-center gap-2 rounded-full border border-amber-500/40 px-5 py-2.5 text-sm font-semibold text-amber-400 hover:bg-amber-500/10">{expanded?'Masquer notre vision':'Découvrir notre vision'}<ChevronDown className={'h-4 w-4 transition-transform '+(expanded?'rotate-180':'')}/></button>
 {expanded&&<div id="vision-details" className="mt-6 grid gap-3 text-left sm:grid-cols-2">{pillars.map(({icon:Icon,title,description})=><article key={title} className="rounded-xl border border-neutral-800 bg-neutral-950/80 p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400"><Icon className="h-5 w-5"/></span><h3 className="text-sm font-semibold text-white">{title}</h3></div><p className="mt-3 text-sm leading-relaxed text-neutral-400">{description}</p></article>)}<div className="sm:col-span-2 flex items-center justify-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4 text-left"><BookOpen className="h-6 w-6 shrink-0 text-amber-400"/><p className="text-sm text-neutral-300">Le savoir vous accompagne partout : sur smartphone, tablette et ordinateur.</p></div></div>}
 </div></section>;
};
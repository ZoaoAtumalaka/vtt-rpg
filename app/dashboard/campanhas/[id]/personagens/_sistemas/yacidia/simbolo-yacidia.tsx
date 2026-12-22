import type { ReactNode } from "react";

const caminhos: Record<string, ReactNode> = {
  Tanque: <><path d="M12 2 21 6v6c0 5-4 8-9 11-5-3-9-6-9-11V6Z"/><path d="m12 5 0 14M6 10h12"/></>,
  Combatente: <><path d="M22 2 20 9 11 18 6 13 15 4Z" fill="currentColor" fillOpacity=".32"/><path d="m22 2-13.5 13.5M4 12l8 8" strokeWidth="2"/><path d="m7 16-4 4 1 1 4-4" fill="currentColor"/><circle cx="3" cy="21" r="1.5" fill="currentColor"/></>,
  Suporte: <><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/><path d="M12 6v12M6 12h12"/></>,
  raca: <><circle cx="12" cy="6" r="3.3"/><path d="M4 22v-4a8 8 0 0 1 16 0v4M8 22v-4m8 4v-4"/></>,
  classe: <><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/><path d="M12 8v7m-3-3h6"/></>,
  proficiencia: <><path d="M3 5h7l2 3 2-3h7v14h-7l-2 2-2-2H3Z"/><path d="M12 8v13M6 9h3m-3 4h3m6-4h3m-3 4h3"/></>,
  antecedente: <><circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 2 2-5Z"/></>,
  "Boca maldita": <><path d="M3 8c3-5 15-5 18 0l-2 9-7 4-7-4Z"/><path d="m4 10 4 4 4-2 4 2 4-4M8 6v4m8-4v4"/></>,
  "Canalização do arcano": <><path d="M12 2C8 9 5 10 5 15a7 7 0 0 0 14 0c0-4-3-7-5-9l-1 6-3-3Z"/><path d="M9 20c-1-3 3-5 3-8 1 3 5 6 3 8"/></>,
  "Condição passiva": <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,
  Encantamento: <><path d="m12 2 2 7 7 3-7 2-2 8-3-8-7-2 7-3Z"/><path d="m4 3 3 3m13-3-3 3M4 21l3-3m13 3-3-3"/></>,
  Conjuração: <><path d="m12 2 10 17H2Z M12 22 2 5h20Z"/><circle cx="12" cy="12" r="3"/></>,
  "Maldição": <><path d="M3 3c1 7 6 5 9 10 3-5 8-3 9-10 2 8-2 13-9 19C5 16 1 11 3 3Z"/><path d="m6 10 4 3m8-3-4 3"/></>,
  "Corrupção mística": <><path d="m12 2 3 6 5-3-2 8 4 3-7 2-3 5-3-5-7-2 4-3-2-8 5 3Z"/><path d="m12 8-2 5 4 1-2 5"/></>,
  Ritual: <><circle cx="12" cy="12" r="10"/><path d="m12 4 8 13H4Zm0 0v15M5 10l14 0"/></>,
  "Magia feérica": <><path d="M12 12C3-2-4 8 9 14c-9 0-6 10 3 2 9 8 12-2 3-2 13-6 6-16-3-2ZM12 9v12"/></>,
  Alquimia: <><path d="M9 2h6M10 2v7L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V2M7 15h10"/><circle cx="11" cy="18" r="1"/></>,
  "Pacto / bênção": <><path d="m2 10 5-6 5 3 5-3 5 6-8 10a3 3 0 0 1-4 0Z"/><path d="m7 14 5-6 5 5"/></>,
  "Intervenção divina": <><path d="M12 2v3M3 6l3 3m15-3-3 3M1 13h4m14 0h4M6 19l-3 3m15-3 3 3"/><circle cx="12" cy="13" r="5"/></>,
  "Item encantado": <><path d="m12 2 9 6-3 11-6 3-6-3L3 8Z"/><path d="m3 8 9 5 9-5m-9 5v9"/></>,
  "Sem técnica": <><circle cx="12" cy="12" r="9"/><path d="M5.5 5.5 18.5 18.5"/></>,
  patacas: <><path d="M7 2h9l-2 5c5 3 8 7 7 11-.5 3-4 4-10 4S1 20 2 16c1-4 5-7 7-9Z" fill="currentColor" fillOpacity=".19"/><path d="M8 7h7M7 3l3 4m5-4-2 4" strokeWidth="1.8"/><circle cx="11.5" cy="15" r="4.2" fill="currentColor" fillOpacity=".24"/><path d="M11 18v-6m-1 0h2a1.5 1.5 0 0 1 0 3h-1"/><ellipse cx="19" cy="19" rx="3" ry="1.5" fill="#b78530"/><path d="M16 19v2c0 1 6 1 6 0v-2" fill="currentColor" fillOpacity=".3"/></>,
  trofeu: <><path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2v2c0 3 2 5 5 5m11-7h4v2c0 3-2 5-5 5M12 15v4m-5 2h10l-2-2H9Z" fill="currentColor" fillOpacity=".19"/><path d="m12 6 1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 8.3l2-.3Z" fill="currentColor" strokeWidth=".7"/></>,
  recompensa: <><path d="m12 2 3 3 4 .5.5 4 3 3-3 3-.5 4-4 .5-3 3-3-3-4-.5-.5-4-3-3 3-3 .5-4L9 5Z" fill="currentColor" fillOpacity=".18"/><path d="m12 7 1.6 3.2 3.5.5-2.5 2.5.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.5 3.5-.5Z" fill="currentColor"/></>,
  missao: <><path d="M5 3h14v18l-7-4-7 4Z" fill="currentColor" fillOpacity=".14"/><path d="M12 6v6m0 2v.1" strokeWidth="2.8"/></>,
  concluido: <><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7" strokeWidth="2.5"/></>,
  dado: <><path d="m12 2 9 5v10l-9 5-9-5V7Z" fill="currentColor" fillOpacity=".15"/><path d="m12 2 5 10-5 10-5-10Zm-9 5 14 5-14 5m18-10L7 12l14 5"/></>,
  pin: <><path d="m9 3 7 7 3-1 2 2-8 8-2-2 1-3-7-7Z"/><path d="m11 15-8 7"/></>,
  vida: <path d="M12 21 3 12C-2 4 7 0 12 6 17 0 26 4 21 12Z"/>,
  Outro: <><path d="m12 2 10 10-10 10L2 12Z"/><circle cx="12" cy="12" r="3"/></>,
};

export default function SimboloYacidia({ nome, className }: { nome: string; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{caminhos[nome] || caminhos.Outro}</svg>;
}

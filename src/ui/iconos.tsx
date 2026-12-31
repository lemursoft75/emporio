import type { ReactNode } from 'react'
import type { Depto, Tipo } from '../motor/datos'
const L = { stroke: '#1c1f3a', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const I: Record<string, ReactNode> = {
  pan: <><path d="M3 14c0-5 5-8 10-8s8 3 8 7-3 6-9 6-9-1-9-5Z" fill="#e2a04a" {...L} /><path d="m8 9 2 4m2-5 2 4m2-3 1 3" fill="none" {...L} /></>,
  queso: <><path d="M3 13 15 5c4 0 6 3 6 8v6H3Z" fill="#ffd04a" {...L} /><path d="M3 13h18" {...L} /><circle cx="8" cy="16" r="1.4" fill="#c98a12" /><circle cx="15" cy="16.3" r="1.7" fill="#c98a12" /></>,
  cafe: <><path d="M6 4h12l-1 4 1 13H6L7 8Z" fill="#7a4326" {...L} /><path d="M7 8h10" {...L} /><ellipse cx="12" cy="14" rx="3" ry="3.6" fill="#f3dcc0" {...L} /><path d="M12 10.500c-1.5 2 1.5 4 0 7" fill="none" {...L} /></>,
  chocolate: <><rect x="5" y="3" width="14" height="18" rx="1.5" fill="#6b3a24" {...L} /><path d="M5 12h14v7.500a1.5 1.5 0 0 1-1.5 1.500h-11A1.5 1.5 0 0 1 5 19.500Z" fill="#e5246f" {...L} /><path d="M12 3v9M5 7.500h14" {...L} /></>,
  galletas: <><circle cx="12" cy="12" r="9" fill="#e3ab62" {...L} /><g fill="#5b2f1c"><circle cx="9" cy="8.5" r="1.4" /><circle cx="15" cy="10" r="1.4" /><circle cx="8.5" cy="14.5" r="1.4" /><circle cx="14" cy="16" r="1.4" /></g></>,
  helado: <><path d="m7 11 5 11 5-11Z" fill="#e3ab62" {...L} /><circle cx="12" cy="7.5" r="5.5" fill="#ff9ec4" {...L} /><path d="M9 6c1-1.5 2-2 3.5-2" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></>,
  camiseta: <path d="m8 3-6 4 2.5 4L7 10v11h10V10l2.5 1L22 7l-6-4c-1 2.5-7 2.5-8 0Z" fill="#17a2a2" {...L} />,
  jeans: <><path d="M6 3h12l2 18h-6l-2-11-2 11H4Z" fill="#3f63d8" {...L} /><path d="M6 6.500h12M12 6.500V10" {...L} /></>,
  zapatos: <><path d="M3 8c3 2 5 1 6-1 2 4 5 6 10 7 2 .4 2.5 2 2.5 4H3Z" fill="#b4562b" {...L} /><path d="M3 18h18.500v2H3Z" fill="#fff" {...L} /><path d="m11 11 1.5-1.500M13.5 13 15 11.3" {...L} /></>,
  bolso: <><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" {...L} /><path d="M4 10h16l1 11H3Z" fill="#d8402f" {...L} /><path d="M9.5 14h5" {...L} /></>,
  refresco: <><path d="M9 2h6v4l2 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10l2-4Z" fill="#7a2f1d" {...L} /><path d="M7 12h10v5H7Z" fill="#d8402f" {...L} /></>,
  tortilla: <><ellipse cx="12" cy="17" rx="9" ry="4" fill="#d9a94e" {...L} /><ellipse cx="12" cy="13.5" rx="9" ry="4" fill="#efc873" {...L} /><ellipse cx="12" cy="10" rx="9" ry="4" fill="#f8dc97" {...L} /></>,
  embutidos: <><path d="M4 8c0 9 7 13 14 12 3-1 3-5 0-5-5 0-8-3-8-8 0-4-6-3-6 1Z" fill="#d9614c" {...L} /><path d="M8 12c1 2 3 4 5 5" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></>,
  botanas: <><path d="M5 3h14l-1 3 1 12-1 3H6l-1-3L6 6Z" fill="#f08a00" {...L} /><path d="m12 9 4 7H8Z" fill="#ffd04a" {...L} /></>,
  maiz: <><path d="M12 2c4 2 5 7 4 13l-4 5-4-5C7 9 8 4 12 2Z" fill="#ffd04a" {...L} /><path d="M9 8h6M8.500 12h7M12 3v14" {...L} /><path d="M12 22c-5 0-7-4-7-9 4 1 7 4 7 9Zm0 0c5 0 7-4 7-9-4 1-7 4-7 9Z" fill="#7a9a3a" {...L} /></>,
  cerdo: <><circle cx="12" cy="13" r="8" fill="#ffb3c4" {...L} /><path d="m5 8-1-4 5 2m10 2 1-4-5 2" fill="#ffb3c4" {...L} /><ellipse cx="12" cy="15" rx="3.5" ry="2.5" fill="#f2849f" {...L} /><path d="M11 15h.01m2 0h.01M9 11h.01m6 0h.01" {...L} strokeWidth="2" /></>,
  granos: <><path d="M6 7c-3 4-3 14 1 14h10c4 0 4-10 1-14Z" fill="#e8c890" {...L} /><path d="M7 7c-2-3 0-4 2-3s4 1 6 0 4 0 2 3Z" fill="#d8402f" {...L} /><path d="M10 13h.01m4 1h.01M12 17h.01" {...L} strokeWidth="2.5" /></>,
  frijol: <><path d="M5 9c1-5 8-6 9-2 .5 2 2 2 3.5 3 4 3 2 10-4 10C8 20 4 14 5 9Z" fill="#7a2f3a" {...L} /><path d="M8 9c0 4 2 7 5 8" fill="none" stroke="#d99aa2" strokeWidth="1.5" strokeLinecap="round" /></>,
  trigo: <><path d="M12 22V6" fill="none" {...L} /><g fill="#f2bd3a" {...L}><path d="M12 7c-2-2-2-3.5 0-5.5 2 2 2 3.5 0 5.500Z" /><path d="M12 12c-4 0-5-2-5-4.5 3 0 5 1.5 5 4.500Zm0 0c4 0 5-2 5-4.5-3 0-5 1.5-5 4.500ZM12 17.500c-4 0-5-2-5-4.5 3 0 5 1.5 5 4.500Zm0 0c4 0 5-2 5-4.5-3 0-5 1.5-5 4.500Z" /></g></>,
  leche: <><path d="M8 3h8v4l2 4v10H6V11l2-4Z" fill="#fff" {...L} /><path d="M6 13h12v5H6Z" fill="#5aa9e6" {...L} /></>,
  azucar: <><path d="m12 4 8 4v8l-8 5-8-5V8Z" fill="#fff" {...L} /><path d="m4 8 8 4.500L20 8M12 12.500V21" fill="none" {...L} /></>,
  cafeverde: <><ellipse cx="9" cy="13" rx="5" ry="7" transform="rotate(-25 9 13)" fill="#8fae4b" {...L} /><path d="M7 7.500c3 3-1 6 4 11" fill="none" {...L} /><circle cx="17" cy="7" r="3.5" fill="#d8402f" {...L} /></>,
  cacao: <><path d="M5 19C2 11 9 3 19 4c1 10-6 18-14 15Z" fill="#c4622a" {...L} /><path d="M6 18C8 12 12 8 18 5M9 19c5-2 8-6 9.5-11" fill="none" {...L} /></>,
  algodon: <><path d="M12 22v-7" {...L} /><g fill="#fff" {...L}><circle cx="8" cy="11" r="4" /><circle cx="16" cy="11" r="4" /><circle cx="12" cy="7" r="4.2" /></g><path d="M7 15c2 2.5 8 2.5 10 0l-5 3Z" fill="#7a9a3a" {...L} /></>,
  cuero: <path d="M7 3c1 2 9 2 10 0l3 3-2 4c0 3 1 5 3 7l-4 4c-2-2-8-2-10 0l-4-4c2-2 3-4 3-7L4 6Z" fill="#c98350" {...L} />,
  salsa: <><path d="M9 2h6v4l2 3v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3Z" fill="#d8402f" {...L} /><path d="M7 12h10v6H7Z" fill="#ffd04a" {...L} /><path d="M9 5h6" {...L} /></>,
  verdura: <><path d="M3 12h18l-2 9H5Z" fill="#c98350" {...L} /><circle cx="8.500" cy="9" r="3.5" fill="#d8402f" {...L} /><path d="M12 12c-1-5 1-9 5-10 3 3 3 7 1 10Z" fill="#7a9a3a" {...L} /></>,
  tomate: <><circle cx="12" cy="14" r="8" fill="#d8402f" {...L} /><path d="m12 8-4-2 4-1V2m0 3 4 1-4 2" fill="#7a9a3a" {...L} /></>,
  chile: <><path d="M7 6c6 0 9 4 14 13C11 20 4 14 5 7Z" fill="#4f8743" {...L} /><path d="M6 6 3 3" {...L} /></>,
  caucho: <><path d="M12 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13Z" fill="#e9e6d8" {...L} /><path d="M9 15a3 3 0 0 0 3 3" fill="none" {...L} /></>,
}
export const Icono = ({ p, s = 26 }: { p: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">{I[p]}</svg>

const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const G: Record<string, string> = {
  compra: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
  produccion: 'M12 8.500a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2',
  venta: 'M3 12V4h8l10 10-7 7ZM7.5 8h.01', publicidad: 'M4 10v4h4l9 5V5l-9 5Zm17-1v6',
  taller: 'M4 21V11l5-3v3l5-3v3l6-3v13ZM8 21v-5h4v5M16 14v.01M7 5c0-2 3-1 3-3',
  tienda: 'M4 10v10h16V10M3 10l2-6h14l2 6ZM9 20v-6h6v6', fabrica: 'M3 21V10l6 4v-4l6 4V3h5v18Z', granja: 'M4 21V10l8-6 8 6v11ZM9 21v-6h6v6M9 15l6 6m0-6-6 6',
  super: 'M3 9h18l-1-5H4ZM5 9v11h14V9M9 20v-6h6v6', cedis: 'M2 21V9l10-5 10 5v12M6 21v-9h12v9M6 15h12M6 18h12', oficina: 'M5 21V3h9v18M14 9h5v12M3 21h18M8 7h3m-3 4h3m-3 4h3',
  equipo: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  inicio: 'M3 11.5 12 4l9 7.5M5.500 9.500V20h13V9.500M10 20v-5.500h4V20',
  sonido: 'M4 9.5v5h4l5 4v-13l-5 4ZM16.5 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', silencio: 'M4 9.5v5h4l5 4v-13l-5 4ZM16.5 9.500l5 5m0-5-5 5',
  mapa: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15', empresas: 'M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2m-2 4h2m-2 4h2', mercado: 'M4 20V10m6 10V4m6 16v-8m5 8H2', finanzas: 'M4 4h16v16H4ZM8 15l3-4 2 2 3-5', objetivos: 'M5 21V4h13l-3 4.500L18 13H5',
  buzon: 'M3 6h18v13H3ZM3 7l9 7 9-7',
  pausa: 'M8 5v14M16 5v14', play: 'M7 4v16l13-8Z', x: 'M6 6l12 12M18 6 6 18', atras: 'M15 5l-7 7 7 7', mas: 'M12 5v14M5 12h14', alerta: 'M12 3 2 20h20ZM12 10v4m0 3h.01',
}
export const Glifo = ({ n, s = 22 }: { n: Depto | Tipo | string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d={G[n]} {...T} /></svg>

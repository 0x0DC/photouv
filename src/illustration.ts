const paths = {
  inspect:'M9 3H4v5m11-5h5v5M4 16v5h5m6 0h5v-5M8 12h8',
  split:'M3 5h6v14H3zm12 0h6v14h-6zM12 2v20',
  shield:'m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8 12l3 3 5-6',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  down:'m6 9 6 6 6-6',
  close:'M6 6l12 12M6 18 18 6',
  folder:'M3 19V5h7l2 3h9v11z',
  reset:'M4 11a8 8 0 1 1 1.5 6M4 4v7h7',
  sample:'M4 3h16v13H4zM4 13l5-5 5 5 3-3 3 3M5 20h14',
  lens:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  date:'M4 5h16v16H4zM4 10h16M8 3v5m8-5v5m-8 6h3',
  author:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  orient:'M5 9h10v12H5zM11 3a10 10 0 0 1 10 10m-3-3 3 3 2-4',
  photo:'M3 4H21v16H3zM3 17l6-6 6 6 3-3 3 3M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  list:'M4 6h3m4 0h9M4 12h3m4 0h9M4 18h3m4 0h9',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  text:'M4 7V4h16v3M12 4v16M8 20h8',
  link:'m10 14 4-4M8 10l-4 4a4.24 4.24 0 0 0 6 6l4-4M16 14l4-4a4.24 4.24 0 0 0-6-6l-4 4',
  file:'M14 2H5v20h14V7l-5-5v5h5M9 12h6m-6 4h6',
  settings:'M5 6h14M5 18h14M8 6v5m8 2v5',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
  arrow:'M4 12h16m-6-6 6 6-6 6'
}
export type SymbolName = keyof typeof paths
export function icon(name:SymbolName,size=18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

// A layered viewfinder drawn for the drop target. No remote assets.
export function landscape(id: number) {
  const ring = Array.from({length:60},(_,i) =>
    `<path transform="rotate(${6*i})" d="M0 -${i%5===0?78:83}v-${i%5===0?10:4}" opacity="${i%5===0?0.65:0.33}"/>`
  ).join('')
  const grid = Array.from({length:7},(_,i) =>
    `<path d="M65 ${132+8*i}q76 -71 163 -4t177 -9" stroke="#ffe0a2" stroke-width=".8" opacity="${0.4-i*.05}"/>`
  ).join('')
  return `<svg class="art" aria-hidden="true" viewBox="0 0 464 220" fill="none">
    <defs>
      <radialGradient id="sky${id}"><stop stop-color="#f8a233" stop-opacity=".32"/><stop offset="1" stop-color="#f8a233" stop-opacity="0"/></radialGradient>
      <linearGradient id="sun${id}" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".5" stop-color="#ffce55"/><stop offset="1" stop-color="#ec7d4d"/></linearGradient>
      <linearGradient id="fade${id}" x2="0" y2="1"><stop offset=".54" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
      <mask id="land${id}"><rect x="65" y="12" width="340" height="202" fill="url(#fade${id})"/></mask>
    </defs>
    <ellipse cx="232" cy="106" rx="211" ry="113" fill="url(#sky${id})"/>
    <g transform="translate(232 110)" stroke="#ffda63">${ring}<circle r="73" opacity=".24"/><circle r="97" opacity=".14"/></g>
    <path d="M41 109h382m-191-107v193" stroke="#ffda63" opacity=".22" stroke-dasharray="3 5"/>
    <circle cx="232" cy="103" r="52" fill="url(#sun${id})"/>
    <g mask="url(#land${id})">
      <path d="M65 131 100 92l28 12 23-26 60 41 22-10 15 11 63-52 34 29 60 28v104H65Z" fill="#aa683f"/>
      <path d="m151 78 7 28 55 31 16-9Zm160-10-29 59 64-29Z" fill="#734038"/>
      <path d="M65 95q84-22 158 45 58-73 182-28v99H65Z" fill="#5b3e39"/>
      <path d="M65 132q76-71 163-4t177-9v97H65Z" fill="#212129"/>
      ${grid}
      <path d="M65 136q90 55 213-1 75-38 127-14v100H65Z" fill="#12131a"/>
      <path d="M65 136q90 55 213-1 75-38 127-14" stroke="#f4b65f"/>
      <path d="M65 147q90 55 213-1 75-38 127-14M65 155q90 55 213-1 75-38 127-14" stroke="#f4b65f" opacity=".46"/>
    </g>
    <path d="M65 64V28h40m254 0h46v36M65 154v38h40m254 0h46v-38" stroke="#ffda63" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M120 45v12m-6-6h12m217 3v9m-4.5-4.5h9" stroke="#fff1cd"/>
  </svg>`
}

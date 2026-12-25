<template>
  <!-- Dusk over the Saoura: the logo's arch as a low sun, a ksar, palms and the great dune. -->
  <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="hSky" x2="0" y2="1"><stop stop-color="#142238" /><stop offset=".5" stop-color="#31486b" /><stop offset=".78" stop-color="#c98f62" /><stop offset="1" stop-color="#eec68b" /></linearGradient>
      <linearGradient id="hLit" x2="1" y2="1"><stop stop-color="#f0c586" /><stop offset="1" stop-color="#cf9550" /></linearGradient>
      <linearGradient id="hShade" x2="0" y2="1"><stop stop-color="#8f5c38" /><stop offset="1" stop-color="#6b432d" /></linearGradient>
      <linearGradient id="hKsar" x2="0" y2="1"><stop stop-color="#a86a3f" /><stop offset="1" stop-color="#7d4c30" /></linearGradient>
    </defs>
    <rect width="1440" height="620" fill="url(#hSky)" />
    <g fill="#fff"><circle v-for="[x, y, r] in [[90, 70, 1.6], [230, 130, 1.2], [370, 50, 1.8], [520, 105, 1.1], [690, 45, 1.4], [820, 120, 1.2], [1010, 60, 1.7], [1180, 110, 1.2], [1330, 55, 1.5]]" :key="x" :cx="x" :cy="y" :r="r" opacity=".75" /></g>
    <circle cx="300" cy="430" r="104" fill="#f6d590" /><circle cx="300" cy="430" r="82" fill="#fbe7b8" />
    <path d="M0 430C160 392 250 420 420 404s280-46 470-14 330 6 550-22V620H0Z" fill="#a4694a" />
    <!-- great dune: lit face and shadow face meet on the crest -->
    <g transform="translate(0 124) scale(1 .8)">
    <path d="M560 520C740 470 860 300 1010 226c40-20 62-8 92 18 96 82 190 160 338 196V620H480Z" fill="url(#hShade)" />
    <path d="M560 520C740 470 860 300 1010 226c14-7 26-10 37-9-62 62-26 112-86 178-52 58-20 104-110 225H420Z" fill="url(#hLit)" />
    </g>
    <!-- ksar -->
    <path d="M150 500v-62h34v-26h44v-30h20v-20h34v20h18v44h46v-34h52v52h40v-24h48v80Z" fill="url(#hKsar)" />
    <path d="M248 382h34v-20h-34zM346 392h52v8h-52zM184 412h44v7h-44zM438 420h48v7h-48z" fill="#e3a566" />
    <g fill="#fbdc95"><path d="M196 440a6 6 0 0 1 12 0v14h-12zM258 402a6 6 0 0 1 12 0v14h-12zM312 448a6 6 0 0 1 12 0v14h-12zM362 420a6 6 0 0 1 12 0v14h-12zM456 448a6 6 0 0 1 12 0v14h-12z" /></g>
    <path d="M400 500v-32a12 12 0 0 1 24 0v32z" fill="#3e2a26" />
    <!-- palms -->
    <g v-for="[x, y, s] in [[92, 520, 1], [530, 526, 1.12], [588, 536, .82]]" :key="x" :transform="`translate(${x} ${y}) scale(${s})`">
      <path d="M-4 0C-1-44-3-76-7-112h7C3-76 5-44 6 0Z" fill="#3b2723" />
      <path d="M-3-112c-34-30-60-10-68 18 22-17 44-21 68-18-20-38-2-56 22-58-14 18-20 36-22 58 34-26 62-8 70 20-22-16-44-22-70-20 24 6 38 22 40 46-14-20-26-34-40-46-24 8-36 24-38 46 12-22 24-36 38-46" fill="#22362f" />
    </g>
    <path d="M0 506c190-34 390 4 610 14s480-46 830-8V620H0Z" fill="#e2ad69" />
    <path d="M0 560c260-40 520 22 800 6s430-34 640-8v62H0Z" fill="#f0c888" />
  </svg>
</template>

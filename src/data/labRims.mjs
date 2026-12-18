// Real catalogue photos. Never accept arbitrary remote URLs from the client.
export const rims = [
  ['Method 1056', '5×127', 'method-1056-silver-17x8-5-5x127-et0.jpg'],
  ['7Seven 1742', '5×127', '7seven-1742-17x9-5x127-et0-matte-black.jpg'],
  ['Titania 5643 PM2', '6×135', 'titania-5643-pm2-nut-17x8-5-6x135-et0.webp'],
  ['Titania Xtreme', '6×135', 'titania-5643-xtreme-17x9-6x135-et0.webp'],
  ['Silver 1063', '6×139.7', 'silver-1063-17x8-5-6x139-7-et0.webp'],
  ['Titania TBA', '5×127', 'titania-tba-pm2-17x9-5-5x127-et-38.jpg'],
  ['Titania FF2131', '5×127', 'titania-ff2131-u4b-17x9-5x127-et-12.jpg'],
].map(([name, pcd, file]) => ({name, pcd, file, path: '/images/wheels/' + file}));

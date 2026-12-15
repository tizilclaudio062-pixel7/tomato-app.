// Fonte dos vídeos. Use APENAS conteúdo que você tem direito de transmitir
// (seu próprio acervo, domínio público, ou serviço licenciado com API oficial).
//
// Formato esperado do seu catálogo (JSON hospedado por você):
// { "<malId>": { "1": "https://seu-servidor/anime/123/ep1.m3u8", "2": "..." } }
const CATALOG_URL = ''; // ex.: 'https://seu-servidor.com/catalogo.json'

let cache = null;
export async function getStreamUrl(animeId, episode) {
  if (!CATALOG_URL) return null;
  if (!cache) cache = await (await fetch(CATALOG_URL)).json();
  return cache?.[animeId]?.[episode] || null;
}

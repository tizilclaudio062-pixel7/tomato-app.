const BASE = 'https://api.mangadex.org';
const RATING = 'contentRating[]=safe&contentRating[]=suggestive';

const map = (m) => {
  const cover = m.relationships.find((r) => r.type === 'cover_art')?.attributes?.fileName;
  const t = m.attributes.title;
  return {
    id: m.id,
    title: t.en || t['pt-br'] || Object.values(t)[0] || 'Sem título',
    description: m.attributes.description['pt-br'] || m.attributes.description.en || '',
    cover: cover ? `https://uploads.mangadex.org/covers/${m.id}/${cover}.256.jpg` : null,
  };
};

export async function listManga(query = '', offset = 0) {
  const q = query ? `&title=${encodeURIComponent(query)}` : '&order[followedCount]=desc';
  const r = await fetch(`${BASE}/manga?limit=24&offset=${offset}&includes[]=cover_art&${RATING}${q}`);
  const j = await r.json();
  return (j.data || []).map(map);
}

export async function listChapters(mangaId, lang = 'pt-br') {
  const r = await fetch(
    `${BASE}/manga/${mangaId}/feed?translatedLanguage[]=${lang}&order[chapter]=asc&limit=500&${RATING}`
  );
  const j = await r.json();
  return (j.data || []).map((c) => ({
    id: c.id,
    number: c.attributes.chapter,
    title: c.attributes.title,
  }));
}

export async function chapterPages(chapterId) {
  const r = await fetch(`${BASE}/at-home/server/${chapterId}`);
  const j = await r.json();
  return j.chapter.data.map((f) => `${j.baseUrl}/data/${j.chapter.hash}/${f}`);
}

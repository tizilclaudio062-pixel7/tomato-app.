import AsyncStorage from '@react-native-async-storage/async-storage';
const get = async (k, d) => { try { const v = await AsyncStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => AsyncStorage.setItem(k, JSON.stringify(v));

export const getLibrary = () => get('library', []);
export async function toggleLibrary(manga) {
  const lib = await getLibrary();
  const next = lib.some((m) => m.id === manga.id) ? lib.filter((m) => m.id !== manga.id) : [manga, ...lib];
  await set('library', next);
  return next;
}
export const getHistory = () => get('history', []);
export async function addHistory(manga, chapter) {
  const h = (await getHistory()).filter((x) => x.manga.id !== manga.id);
  await set('history', [{ manga, chapter, at: Date.now() }, ...h].slice(0, 50));
}
export const getProfile = () => get('profile', { name: '' });
export const saveProfile = (p) => set('profile', p);
export const getComments = (chapterId) => get('c:' + chapterId, []);
export const addComment = async (chapterId, text, name) => {
  const c = await getComments(chapterId);
  const next = [{ text, name: name || 'Anônimo', at: Date.now() }, ...c];
  await set('c:' + chapterId, next);
  return next;
};

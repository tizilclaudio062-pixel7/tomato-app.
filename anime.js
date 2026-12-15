import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, TextInput, ActivityIndicator,
  ScrollView, Dimensions, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { Video, ResizeMode } from 'expo-av';
import { getStreamUrl } from './sources';

const W = Dimensions.get('window').width;
const RED = '#e5472f';
const J = 'https://api.jikan.moe/v4';

const map = (a) => ({
  id: String(a.mal_id),
  title: a.title_english || a.title,
  cover: a.images?.jpg?.image_url,
  synopsis: a.synopsis || '',
  trailer: a.trailer?.youtube_id || null,
  episodes: a.episodes,
});

export function AnimeExplore({ navigation }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async (query) => {
    setLoading(true);
    try {
      const url = query ? `${J}/anime?q=${encodeURIComponent(query)}&sfw=true&limit=24` : `${J}/top/anime?sfw=true&limit=24`;
      const j = await (await fetch(url)).json();
      setItems((j.data || []).map(map));
    } catch {}
    setLoading(false);
  }, []);
  useEffect(() => { load(''); }, [load]);
  return (
    <View style={s.screen}>
      <TextInput style={s.input} placeholder="Buscar anime…" placeholderTextColor="#888"
        value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={() => load(q)} />
      {loading ? <ActivityIndicator color={RED} style={{ marginTop: 30 }} /> : null}
      <FlatList data={items} numColumns={3} keyExtractor={(i) => i.id} contentContainerStyle={{ padding: 6 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.card} onPress={() => navigation.navigate('AnimeDetalhes', { anime: item })}>
            <Image source={{ uri: item.cover }} style={s.cover} />
            <Text numberOfLines={2} style={s.cardTitle}>{item.title}</Text>
          </TouchableOpacity>
        )} />
    </View>
  );
}

export function AnimeDetails({ route, navigation }) {
  const { anime } = route.params;
  const [eps, setEps] = useState(null);
  useEffect(() => {
    fetch(`${J}/anime/${anime.id}/episodes`).then((r) => r.json())
      .then((j) => setEps((j.data || []).map((e) => ({ n: String(e.mal_id), title: e.title }))))
      .catch(() => setEps([]));
  }, [anime.id]);
  return (
    <ScrollView style={s.screen}>
      {anime.trailer ? (
        <View style={{ height: W * 0.5625 }}>
          <WebView source={{ uri: `https://www.youtube.com/embed/${anime.trailer}` }}
            allowsInlineMediaPlayback javaScriptEnabled />
        </View>
      ) : <Image source={{ uri: anime.cover }} style={{ width: W, height: W * 0.6 }} resizeMode="cover" />}
      <Text style={s.h}>{anime.title}</Text>
      <Text style={[s.t, { paddingHorizontal: 12 }]} numberOfLines={6}>{anime.synopsis}</Text>
      <Text style={s.h}>Episódios</Text>
      {eps === null ? <ActivityIndicator color={RED} /> : null}
      {(eps || []).map((e) => (
        <TouchableOpacity key={e.n} style={s.row}
          onPress={() => navigation.navigate('Player', { anime, episode: e })}>
          <Text style={s.t}>Ep. {e.n} — {e.title}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export function Player({ route, navigation }) {
  const { anime, episode } = route.params;
  const [url, setUrl] = useState(undefined);
  useEffect(() => {
    navigation.setOptions({ title: `${anime.title} — Ep. ${episode.n}` });
    getStreamUrl(anime.id, episode.n).then(setUrl).catch(() => setUrl(null));
  }, []);
  if (url === undefined) return <ActivityIndicator color={RED} style={{ marginTop: 60 }} />;
  if (!url) return (
    <View style={[s.screen, { padding: 20 }]}>
      <Text style={s.t}>Nenhuma fonte de vídeo configurada para este episódio. Edite o arquivo sources.js
        com o seu catálogo (conteúdo que você tem direito de transmitir).</Text>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center' }}>
      <Video source={{ uri: url }} style={{ width: W, height: W * 0.5625 }}
        useNativeControls shouldPlay resizeMode={ResizeMode.CONTAIN} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0b0b' },
  card: { width: (W - 36) / 3, margin: 6 },
  cover: { width: '100%', aspectRatio: 0.7, borderRadius: 6, backgroundColor: '#222' },
  cardTitle: { color: '#fff', fontSize: 12, marginTop: 4 },
  input: { backgroundColor: '#1c1c1c', color: '#fff', margin: 8, padding: 10, borderRadius: 8 },
  h: { color: '#fff', fontSize: 18, fontWeight: '700', padding: 12 },
  t: { color: '#ddd', fontSize: 14 },
  row: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#222' },
});

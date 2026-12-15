import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, TextInput, ActivityIndicator,
  StyleSheet, Dimensions, ScrollView, StatusBar } from 'react-native';
import { NavigationContainer, DarkTheme, useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as api from './api';
import * as store from './storage';
import { AnimeExplore, AnimeDetails, Player } from './anime';

const W = Dimensions.get('window').width;
const RED = '#e5472f';
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Grid({ data, onPress, onEnd, header }) {
  return (
    <FlatList
      data={data} numColumns={3} keyExtractor={(i) => i.id}
      ListHeaderComponent={header} onEndReached={onEnd} onEndReachedThreshold={0.5}
      contentContainerStyle={{ padding: 6 }}
      renderItem={({ item }) => (
        <TouchableOpacity style={s.card} onPress={() => onPress(item)}>
          {item.cover ? <Image source={{ uri: item.cover }} style={s.cover} /> : <View style={s.cover} />}
          <Text numberOfLines={2} style={s.cardTitle}>{item.title}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

function Explore({ navigation }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async (query, offset = 0) => {
    setLoading(true);
    try { const r = await api.listManga(query, offset); setItems((p) => (offset ? [...p, ...r] : r)); } catch {}
    setLoading(false);
  }, []);
  useEffect(() => { load(''); }, [load]);
  return (
    <View style={s.screen}>
      <TextInput style={s.input} placeholder="Buscar mangá…" placeholderTextColor="#888"
        value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={() => load(q)} />
      {loading && !items.length ? <ActivityIndicator color={RED} style={{ marginTop: 40 }} /> : null}
      <Grid data={items} onPress={(m) => navigation.navigate('Detalhes', { manga: m })}
        onEnd={() => !q && !loading && load('', items.length)} />
    </View>
  );
}

function Library({ navigation }) {
  const [lib, setLib] = useState([]);
  const [hist, setHist] = useState([]);
  useFocusEffect(useCallback(() => { store.getLibrary().then(setLib); store.getHistory().then(setHist); }, []));
  return (
    <View style={s.screen}>
      <Grid data={lib} onPress={(m) => navigation.navigate('Detalhes', { manga: m })}
        header={<Text style={s.h}>Favoritos {lib.length ? '' : '(vazio)'}</Text>} />
      <Text style={s.h}>Histórico</Text>
      <ScrollView style={{ maxHeight: 150 }}>
        {hist.map((h) => (
          <TouchableOpacity key={h.manga.id} style={s.row}
            onPress={() => navigation.navigate('Detalhes', { manga: h.manga })}>
            <Text style={s.t} numberOfLines={1}>{h.manga.title} — cap. {h.chapter.number || '?'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function Profile() {
  const [name, setName] = useState('');
  useEffect(() => { store.getProfile().then((p) => setName(p.name)); }, []);
  return (
    <View style={[s.screen, { padding: 16 }]}>
      <Text style={s.h}>Perfil</Text>
      <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Seu nome"
        placeholderTextColor="#888" />
      <TouchableOpacity style={s.btn} onPress={() => store.saveProfile({ name })}>
        <Text style={s.btnT}>Salvar</Text>
      </TouchableOpacity>
    </View>
  );
}

function Details({ route, navigation }) {
  const { manga } = route.params;
  const [chapters, setChapters] = useState(null);
  const [fav, setFav] = useState(false);
  useEffect(() => {
    api.listChapters(manga.id).then(setChapters).catch(() => setChapters([]));
    store.getLibrary().then((l) => setFav(l.some((m) => m.id === manga.id)));
  }, [manga.id]);
  return (
    <ScrollView style={s.screen}>
      <View style={{ flexDirection: 'row', padding: 12 }}>
        {manga.cover ? <Image source={{ uri: manga.cover }} style={{ width: 110, height: 160, borderRadius: 6 }} /> : null}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[s.h, { padding: 0 }]}>{manga.title}</Text>
          <TouchableOpacity style={s.btn} onPress={async () => { const l = await store.toggleLibrary(manga); setFav(l.some((m) => m.id === manga.id)); }}>
            <Text style={s.btnT}>{fav ? '★ Nos favoritos' : '☆ Favoritar'}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={[s.t, { padding: 12 }]} numberOfLines={6}>{manga.description}</Text>
      <Text style={s.h}>Capítulos</Text>
      {chapters === null ? <ActivityIndicator color={RED} /> : null}
      {chapters && !chapters.length ? <Text style={[s.t, { padding: 12 }]}>Nenhum capítulo em português.</Text> : null}
      {(chapters || []).map((c) => (
        <TouchableOpacity key={c.id} style={s.row}
          onPress={() => navigation.navigate('Leitor', { manga, chapter: c, chapters })}>
          <Text style={s.t}>Cap. {c.number || '?'} {c.title ? `— ${c.title}` : ''}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function ReaderImage({ uri }) {
  const [h, setH] = useState(W * 1.4);
  useEffect(() => { Image.getSize(uri, (w, hh) => setH((hh / w) * W), () => {}); }, [uri]);
  return <Image source={{ uri }} style={{ width: W, height: h }} resizeMode="contain" />;
}

function Reader({ route, navigation }) {
  const { manga, chapter, chapters } = route.params;
  const [pages, setPages] = useState(null);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const idx = chapters.findIndex((c) => c.id === chapter.id);
  useEffect(() => {
    navigation.setOptions({ title: `Cap. ${chapter.number || '?'}` });
    setPages(null);
    api.chapterPages(chapter.id).then(setPages).catch(() => setPages([]));
    store.addHistory(manga, chapter);
    store.getComments(chapter.id).then(setComments);
    store.getProfile().then((p) => setName(p.name));
  }, [chapter.id]);
  const go = (d) => chapters[idx + d] && navigation.replace('Leitor', { manga, chapter: chapters[idx + d], chapters });
  return (
    <ScrollView style={{ backgroundColor: '#000' }}>
      {pages === null ? <ActivityIndicator color={RED} style={{ marginTop: 40 }} /> : null}
      {(pages || []).map((p) => <ReaderImage key={p} uri={p} />)}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 12 }}>
        <TouchableOpacity style={s.btn} onPress={() => go(-1)}><Text style={s.btnT}>◀ Anterior</Text></TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={() => go(1)}><Text style={s.btnT}>Próximo ▶</Text></TouchableOpacity>
      </View>
      <Text style={s.h}>Comentários</Text>
      <TextInput style={s.input} value={text} onChangeText={setText} placeholder="Comente…" placeholderTextColor="#888" />
      <TouchableOpacity style={[s.btn, { margin: 8 }]} onPress={async () => {
        if (!text.trim()) return;
        setComments(await store.addComment(chapter.id, text.trim(), name)); setText('');
      }}><Text style={s.btnT}>Enviar</Text></TouchableOpacity>
      {comments.map((c) => (
        <View key={c.at} style={s.row}><Text style={[s.t, { fontWeight: '700' }]}>{c.name}</Text><Text style={s.t}>{c.text}</Text></View>
      ))}
    </ScrollView>
  );
}

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: RED, headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff' }}>
      <Tab.Screen name="Anime" component={AnimeExplore} />
      <Tab.Screen name="Mangá" component={Explore} />
      <Tab.Screen name="Biblioteca" component={Library} />
      <Tab.Screen name="Perfil" component={Profile} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer theme={DarkTheme}>
      <StatusBar barStyle="light-content" />
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff' }}>
        <Stack.Screen name="Início" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Detalhes" component={Details} options={{ title: 'Mangá' }} />
        <Stack.Screen name="Leitor" component={Reader} />
        <Stack.Screen name="AnimeDetalhes" component={AnimeDetails} options={{ title: 'Anime' }} />
        <Stack.Screen name="Player" component={Player} />
      </Stack.Navigator>
    </NavigationContainer>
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
  btn: { backgroundColor: RED, padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnT: { color: '#fff', fontWeight: '700' },
});

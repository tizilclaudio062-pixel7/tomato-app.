# Tomato (leitor de mangá) — Expo

## Rodar
1. Instale Node.js 18+.
2. `npm install`
3. `npx expo start` e abra no celular com o app Expo Go (ou `npm run android` com emulador).

## Gerar APK
`npm i -g eas-cli && eas build -p android --profile preview`

## Funções
Explorar/busca, detalhes, capítulos em pt-br, leitor vertical, favoritos, histórico,
perfil e comentários (locais no aparelho). Fonte de conteúdo: API pública do MangaDex.

## Anime
Aba Anime: catálogo e trailers via Jikan (MyAnimeList), lista de episódios e player (expo-av).
Os vídeos dos episódios vêm do `sources.js`: aponte `CATALOG_URL` para um JSON seu com links
(.mp4/.m3u8) de conteúdo que você tem direito de transmitir.

## Gerar o APK na nuvem (sem instalar nada no PC)
1. Crie uma conta grátis em github.com e um repositório novo.
2. Envie todos os arquivos desta pasta (inclusive `.github/workflows/build-apk.yml`) pelo botão "Add file > Upload files".
3. Aba **Actions** > "Gerar APK" > **Run workflow**. Espere uns 10–15 minutos.
4. Na execução concluída, baixe o arquivo `tomato-apk` (zip), extraia e instale o `.apk` no celular
   (permita "instalar apps de fontes desconhecidas").

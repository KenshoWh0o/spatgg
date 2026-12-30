# Polices des images à partager

Deux coupes fixes téléchargées depuis Google Fonts, sous licence SIL Open Font License 1.1 (texte dans `OFL.txt`) :

- `archivo-extracondensed-800.ttf` : Archivo ExtraCondensed ExtraBold, © 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)
- `geist-500.ttf` : Geist Medium, © 2024 The Geist Project Authors (https://github.com/vercel/geist-font)

Le site, lui, charge les mêmes familles par `next/font` (`src/app/fonts.ts`). Ces fichiers ne servent qu'au dessin des images,
qui n'accepte pas les polices variables.

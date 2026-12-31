# Polices des images à partager

Deux coupes fixes téléchargées depuis Google Fonts, sous licence SIL Open Font License 1.1 (texte dans `OFL.txt`) :

- `bricolage-grotesque-800.ttf` : Bricolage Grotesque ExtraBold, © 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)
- `geist-500.ttf` : Geist Medium, © 2024 The Geist Project Authors (https://github.com/vercel/geist-font)

Le site, lui, charge les mêmes familles par `next/font` (`src/app/fonts.ts`). Ces fichiers ne servent qu'au dessin des images,
qui n'accepte pas les polices variables.

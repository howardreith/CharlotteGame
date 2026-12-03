# Art and audio credits

## Original artwork

The playbill's curtain, landing dock, library, observatory, and closed auditorium were generated for *The Quiet Theatre* using OpenAI ImageGen. The open auditorium is an ImageGen edit of the closed stage for continuity across the curtain transition. The neutral rose still life was also generated for this game. It is the source of the prepared JPEG and its matching display preview. The scene and playbill assets are local WebP files in `src/assets/`. The JPEG is served from `public/photograph.jpg`.

Both theatre backgrounds were edited with ImageGen for the revised puzzle. Each shows six console selectors, a brass coupling plate, and an envelope on the left box railing. The symbol marks, including the new theatrical mask, the proscenium emblem, and the navigation icons were drawn for this implementation. The map is a schematic of the game's local paths.

## Audio

Water and interior ambience, mechanism clicks, and curtain movement are synthesized locally using the Web Audio API. The source is `src/game/audio.ts`. Sound is optional and starts on interaction after it is enabled.

## Fonts

The Latin webfont files are served locally. Both families use the SIL Open Font License 1.1.

- Cormorant Garamond by the Cormorant Project Authors, from Fontsource Variable 5.3.0. [Upstream](https://github.com/CatharsisFonts/Cormorant) · [License](../public/licenses/Cormorant-Garamond-OFL.txt)
- Source Sans 3 by Adobe, from Fontsource Variable 5.3.1. [Upstream](https://github.com/adobe-fonts/source-sans) · [License](../public/licenses/Source-Sans-3-OFL.txt)

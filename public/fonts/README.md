# Fuentes locales

La aplicación sirve las tres familias localmente bajo la licencia SIL Open Font License 1.1.

| Familia | Uso | Estilo y peso | Origen | Licencia |
| --- | --- | --- | --- | --- |
| Inter | Interfaz y títulos | Normal, 100–900 | `@fontsource-variable/inter/files/inter-latin-wght-normal.woff2` | `@fontsource-variable/inter/LICENSE` |
| IBM Plex Mono | Cadenas, reglas y datos | Normal, 500 | `@fontsource/ibm-plex-mono/latin-500.css` | `@fontsource/ibm-plex-mono/LICENSE` |
| STIX Two Text | Notación matemática | Cursiva, 400–700 | `stix-two-text-italic-variable.ttf` | [OFL-stix-two-text.txt](./OFL-stix-two-text.txt) |

Las variantes latinas de Inter e IBM Plex Mono se importan desde Fontsource en `src/styles.css`. Las versiones de los paquetes se registran en `package-lock.json`. Los símbolos que faltan en las fuentes locales, como `∅` y `→` en STIX Two Text, se muestran con las fuentes de respaldo del sistema.

## STIX Two Text

El [archivo original de Google Fonts](https://raw.githubusercontent.com/google/fonts/main/ofl/stixtwotext/STIXTwoText-Italic%5Bwght%5D.ttf) del [proyecto STIX](https://github.com/stipub/stixfonts), versión 2.13 b171, se descargó sin modificaciones el 16 de octubre de 2026. Se conserva junto con su [licencia original](https://raw.githubusercontent.com/google/fonts/main/ofl/stixtwotext/OFL.txt).

### SHA-256

```text
88c0e2e316eaff56eddc9e51e4850317e2a1e490bbf758b2dec4793aedba9c74  stix-two-text-italic-variable.ttf
```

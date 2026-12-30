# Juntas homepage, nieuw ontwerp

Ontwerpvoorstel voor de homepage van [juntas.be](https://juntas.be). Dit staat los van de live site: formulieren versturen niets en er zit geen tracking in.

Gewone HTML, CSS en JavaScript, zonder bouwstap: open `index.html` via een lokale server, bv. `python3 -m http.server`.

## Beeldmateriaal

- Foto's: van juntas.be en uit de fotomap van de catalogus 2027.
- Film: drie clips van Mixkit, op de clippagina's gemarkeerd als "Stock Video Free License": 50244 (roeiboot), 4470 (Venetië) en 4131 (Alpen). Het eerste beeld is de groepsfoto van juntas.be. Eigen reisbeelden van Juntas zijn beter: vervang `media/hero.mp4` en `img/hero.webp`.

## Voor livegang

- `noindex` weghalen uit `index.html`
- Reizen, prijzen, aantallen per continent en het aantal bomen uit WordPress laten komen
- Formulieren aan Gravity Forms koppelen, Tag Manager en cookiebalk terugzetten

# Pečenjevce — sajt sela

Statičan sajt (HTML/CSS/JS, bez build koraka). Pokretanje:

```bash
python3 -m http.server 5173
```

pa otvoriti http://127.0.0.1:5173

## Fajlovi
- `index.html` — sve sekcije
- `styles.css` — dizajn
- `app.js` — animacije, pretraga rodova, galerija, Lat/Ćir prekidač
- `data.js` — rodovi, nazivi potesa, atar, domaćinstva, galerija, autori fotografija

## Slike za zamenu (AI vizuali iz Higgsfield-a)
Na sajtu su označene bedžom „AI vizual“. Zameniti pravim fotografijama istog imena:

| Fajl | Gde se koristi | Šta slikati |
|---|---|---|
| `assets/ai/hero.jpg`, `assets/ai/hero.mp4` | (više se ne koriste — hero je sada prolećna dron fotografija `assets/img/hero-prolece.jpg` (Foto Nine, uz dozvolu autora; upscale na 4K, vodeni žig uklonjen); `hero-dron.jpg` je prethodna zimska verzija) | — |
| `assets/ai/krompirijada.jpg` | Privreda — Krompirijada | Atmosfera sa Krompirijade |
| `assets/ai/krompir.jpg` | Privreda — Krompir | Krompir iz njive, vađenje |
| `assets/ai/vinogradi.jpg` | Privreda — Vinova loza | Vinogradi oko sela |
| `assets/ai/pecenezi.jpg` | Pozadina sekcije „Ime“ | Može ostati (ilustracija) |
| `assets/ai/reka.jpg` | (rezerva, nije u upotrebi) | Jablanica u svitanje |

Kad se slika zameni, obrisati `<span class="ai-badge">…</span>` pored nje u `index.html`.

## Izvori
- Wikipedia (sh/sr): Pečenjevce
- poreklo.rs — „Poreklo prezimena, selo Pečenjevce (Leskovac)“, po knjizi J. V. Jovanovića „Leskovačko polje i Babička gora“ (1977)
- Fotografije: Wikimedia Commons (CC BY / CC BY-SA), autori navedeni u futeru sajta i u `assets/credits.json`

# Ræveland Guiden

Mobilvenlig stedsguide til gæster på Rævegravs-Åsen 6, Gilleleje.

## Opdater steder

Al data ligger i **`data.js`**. Åbn filen og rediger arrayet `places`.

### Datastruktur pr. sted

```js
{
  id: "unik-id",           // valgfrit unikt id
  name: "Stedets navn",
  category: "restaurant",  // se kategorier nedenfor
  description_da: "Din beskrivelse på dansk.",
  address: "Adresse, By",
  maps_url: "https://maps.app.goo.gl/..."  // link til stedet i Google Maps
}
```

### Kategorier

| id               | Dansk              | English       |
|------------------|--------------------|---------------|
| `dagligvarer`    | Dagligvarer        | Groceries     |
| `indkob`         | Indkøb             | Shopping      |
| `cafe`           | Café               | Café          |
| `restaurant`     | Restaurant         | Restaurant    |
| `strand`         | Strand & Natur     | Beach & Nature|
| `born`           | Børneaktiviteter   | Kids          |
| `aktiviteter`    | Aktiviteter        | Activities    |
| `sevaerdigheder` | Seværdigheder      | Sights        |

## Synkroniser fra Google Maps

1. Gå til dit Google My Maps: https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7
2. Klik på de tre prikker → **Eksporter til KML**
3. Konverter KML til `data.js`-format (brug et KML-til-JSON-konverteringsværktøj)
4. Udfyld `description_da` og `category` manuelt for hvert sted

## Engelsk oversættelse

Oversættelse sker automatisk via MyMemory API første gang en bruger skifter til engelsk. Oversættelserne caches i browserens `localStorage`, så efterfølgende besøg er øjeblikkelige.

## Deploy

Websitet er statisk HTML/CSS/JS — upload alle tre filer (`index.html`, `data.js`, `app.js`) til en hvilken som helst webhost eller GitHub Pages.

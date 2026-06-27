// Ræveland Guiden — Data
// Opdater denne fil med dine steder fra Google Maps.
// For at synkronisere: eksporter dit Google My Maps som KML,
// og konverter med scriptet i README.md.

const GUIDE_DATA = {
  meta: {
    title: "Ræveland Guiden",
    subtitle_da: "Udvalgte steder i og omkring Gilleleje",
    subtitle_en: "Selected places in and around Gilleleje",
    address: "Rævegravs-Åsen 6, Smidstrup, 3250 Gilleleje",
    maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
  },

  categories: [
    { id: "alle",           da: "Alle",               en: "All"             },
    { id: "dagligvarer",    da: "Dagligvarer",         en: "Groceries"       },
    { id: "indkob",         da: "Indkøb",              en: "Shopping"        },
    { id: "cafe",           da: "Café",                en: "Café"            },
    { id: "restaurant",     da: "Restaurant",          en: "Restaurant"      },
    { id: "strand",         da: "Strand & Natur",      en: "Beach & Nature"  },
    { id: "born",           da: "Børneaktiviteter",    en: "Kids"            },
    { id: "aktiviteter",    da: "Aktiviteter",         en: "Activities"      },
    { id: "sevaerdigheder", da: "Seværdigheder",       en: "Sights"          }
  ],

  places: [
    {
      id: "1",
      name: "SuperBrugsen Gilleleje",
      category: "dagligvarer",
      description_da: "Den lokale superbrugs midt i Gilleleje. God udvalg af lokale varer og friske råvarer. Åbent alle ugens dage.",
      address: "Vesterbrogade 14, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "2",
      name: "Gilleleje Fisk & Røgeri",
      category: "dagligvarer",
      description_da: "Frisk fisk direkte fra havnen. Røget makrel og sild er et must. Køb fiskenes fangst fra dagen — det bliver ikke mere lokalt end det her.",
      address: "Gilleleje Havn, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "3",
      name: "Strandbioscoget",
      category: "indkob",
      description_da: "Charmerende butik med souvenirs, badelegetøj og lokale specialiteter. Perfekt til at finde en gave eller udfylde strandkurven.",
      address: "Gilleleje Strandvej 12, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "4",
      name: "Café Lundeborg",
      category: "cafe",
      description_da: "Hyggelig café i hjertet af Gilleleje med udsigt over havnen. Fremragende kaffe og hjemmebagte kager. Perfekt til en langsom morgen.",
      address: "Havnevej 7, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "5",
      name: "Café Nordstrand",
      category: "cafe",
      description_da: "Afslappet stemning med sandwichs, smoothies og god kaffe. Sidder man udenfor er der dejlig havudsigt. Børnevenlig med legehjørne.",
      address: "Nordstrandsvej 3, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "6",
      name: "Restaurant Gilleleje Havn",
      category: "restaurant",
      description_da: "Klassisk dansk fiskerestaurant på havnen. Smørrebrød til frokost og fiskebuffet om aftenen. Reservér bord — specielt i weekender.",
      address: "Gilleleje Havn 8, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "7",
      name: "Nordkystens Spisehus",
      category: "restaurant",
      description_da: "Nyt, moderne nordisk køkken med lokale råvarer. Åbent torsdag–søndag. Vinen er velvalgt og servicen upåklagelig. Book online.",
      address: "Gilleleje Strandvej 44, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "8",
      name: "Gilleleje Strand",
      category: "strand",
      description_da: "Den store, brede sandstrand ved Gilleleje. 10 minutters gang fra huset. Livredder i sommerperioden. Parkering ved stien fra Strandvejen.",
      address: "Gilleleje Strandvej, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "9",
      name: "Nakkehoved Strand",
      category: "strand",
      description_da: "Mere afsides strand med smukt klitlandskab. Fantastisk solnedgang herfra. Hunde er velkomne. Ingen faciliteter — tag vand med.",
      address: "Nakkehoved, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "10",
      name: "Gilleleje Legepark",
      category: "born",
      description_da: "Stor udendørs legeplads med rutsjebaner, klatrenet og sandkasse. Gratis adgang. Toiletter på stedet. Populær om eftermiddagen.",
      address: "Bregnerødvej 2, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "11",
      name: "Sommerfuglehaven Gilleleje",
      category: "born",
      description_da: "Tropisk sommerfuglehave med hundredevis af eksotiske sommerfugle. Børnene elsker det. Åben maj–september. Tag varmt tøj på indenfor — det er varmt og fugtigt.",
      address: "Bakkevej 14, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "12",
      name: "Kajak & SUP Udlejning",
      category: "aktiviteter",
      description_da: "Udlej kajak eller SUP-brætter ved havnen. Ingen erfaring nødvendig. Guidede ture tilbydes om morgenen. Book i god tid i højsæson.",
      address: "Gilleleje Havn, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "13",
      name: "Gilleleje Golfklub",
      category: "aktiviteter",
      description_da: "Smuk 18-hullers bane med udsigt over Kattegat. Gæstespillere velkomne. Udlejning af udstyr på stedet. Ring og book tee-tid dagen før.",
      address: "Ferlevej 52, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "14",
      name: "Gilleleje Kirke",
      category: "sevaerdigheder",
      description_da: "Romansk kirke fra 1100-tallet med usædvanlig krypt, der gemte jødiske flygtninge under 2. verdenskrig. En stærk og bevægende historisk seværdighed.",
      address: "Gilleleje Kirkevej 1, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    },
    {
      id: "15",
      name: "Nakkehoved Fyr",
      category: "sevaerdigheder",
      description_da: "Danmarks ældste bevarede fyrtårn. Flot udsigt over Kattegat fra toppen. Lille museum på stedet om fyrets og fiskernes historie.",
      address: "Nakkehoved Øst Fyr, 3250 Gilleleje",
      maps_url: "https://maps.app.goo.gl/Lynhf6fX2GEtc8rq7"
    }
  ]
};

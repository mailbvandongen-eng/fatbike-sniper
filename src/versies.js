// Versies van het spel, nieuwste eerst. Bij elke wijziging die spelers merken: bovenaan een versie toevoegen
// (semver: reparatie = laatste cijfer, nieuwe functie of level = middelste) met een korte uitleg in gewone taal.
// tools/versie.mjs zet dit nummer in de pagina en in versie.json; alleen bij een nieuw nummer krijgen spelers de bijwerkknop.
export const VERSIES = [
  { versie: "1.8.0", datum: "4 december 2026", titel: "Spelen met een controller", punten: [
    "Je kunt nu spelen met een controller, zoals de GameSir G8, Backbone, Kishi of een Xbox- of PlayStation-controller.",
    "Rechterstick richten, L2 door de kijker, R2 schieten. Ook de menu's werk je met de controller af.",
    "Zodra je de controller gebruikt, gaan de knoppen op het scherm weg. Raak je het scherm aan, dan komen ze terug.",
  ] },
  { versie: "1.7.0", datum: "3 december 2026", titel: "Versienummer en wijzigingen", punten: [
    "Onder in het beginscherm staat het versienummer. Tik erop en je ziet wat er veranderd is.",
    "Is er een nieuwe versie, dan zie je in het beginscherm de knop Nieuwe versie · bijwerken. Het spel laadt niet meer vanzelf opnieuw.",
  ] },
  { versie: "1.6.0", datum: "27 november 2026", titel: "Level Landlustlaan", punten: [
    "Karpervissen vanaf het balkon in Leidschendam, gefilmd met een drone. Je bent de dronkenlap.",
  ] },
  { versie: "1.5.0", datum: "26 november 2026", titel: "Roxy en namen", punten: [
    "Nieuwe speler Roxy: katapult met verfballen, glibberige groene verf, kauwgom, spinnen en heliumballonnen.",
    "Alle spelers hebben een naam: Bonk, Blitz, Vesper, Pixel, Roxy, Grom en Storm.",
  ] },
  { versie: "1.4.0", datum: "25 november 2026", titel: "Hoekerkade en spelers kiezen", punten: [
    "Nieuw level Hoekerkade in Zoetermeer.",
    "Kies je speler, zoals de tovenares of het jongetje met zijn telefoon.",
    "Wapenkasten, granaten, honkbalknuppel, spannende muziek en echte bomen en grond.",
  ] },
  { versie: "1.3.0", datum: "24 november 2026", titel: "Busken Huethove en kooigevecht", punten: [
    "Nieuw level Busken Huethove in Zoetermeer, met hangjeugd, vuurwerk en karate.",
    "Kooigevecht: één tegen één, met publiek en rondes.",
    "Opties op het beginscherm.",
  ] },
  { versie: "1.2.0", datum: "23 november 2026", titel: "Lopen en rijden", punten: [
    "Van het balkon af: lopen over het plein, vechten, in auto's stappen en missies op straat.",
  ] },
  { versie: "1.1.0", datum: "22 november 2026", titel: "Bonuslevel en echte mensen", punten: [
    "Bonuslevel Van Steelaan: drie minuten, in de winter.",
    "Echte mensen, fietsen en auto's, en het plein zoals het er echt uitziet.",
  ] },
  { versie: "1.0.0", datum: "22 november 2026", titel: "Eerste versie", punten: [
    "Schiet vanaf flat Pleinzicht alle fatbikes op het Julianaplein kapot, zonder mensen te raken.",
  ] },
];

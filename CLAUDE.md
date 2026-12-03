# Fatbike Sniper — werkinstructie

Volg de standaard werkwijze in `/root/.claude/CLAUDE.md`. Aanvullend voor dit spel:

- **Versie:** bij elke wijziging die spelers merken bovenaan `src/versies.js` een versie toevoegen (semver, korte uitleg in gewone taal). `tools/versie.mjs` draait vanzelf vóór elke commit (`.git/hooks/pre-commit`) en zet het versienummer plus een code van alle bestanden (`?v=` voor cache-busting) in `index.html`, `kooi.html` en `versie.json`.
- **Updates:** spelers krijgen alleen bij een hoger versienummer de knop "Nieuwe versie · bijwerken" in het beginscherm en na een ronde. Het spel herlaadt nooit vanzelf.
- **Teksten:** geen teksten in beeld tijdens het spelen.
- **Beeld:** echte modellen en texturen naar foto's en Street View; bronnen en licenties in het paneel Makers.

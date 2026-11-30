# SWE CITY: PARIJSJE – handleiding

## Lokaal starten (laptop)
1. Installeer Node.js 18+ (nodejs.org).
2. In deze map: `npm install` en dan `npm start`.
3. Open http://localhost:3000, kies een personage, naam + pincode, klik **Spelen**. Je krijgt een kamercode.

## Online met vrienden (gratis/goedkoop)
**Render.com**: zet de map op GitHub → New → Web Service → Build `npm install`, Start `npm start`. Je krijgt een https-link; stuur die + de kamercode naar je vrienden. (Gratis plan slaapt in; voor blijvende opslag een Disk koppelen en env `DB_FILE=/data/data.json` zetten.)
Alternatief: Railway/Fly.io (zelfde stappen), of lokaal met `ngrok http 3000`.

## Spelen op gsm
Open dezelfde link in Safari/Chrome. Joystick links, sleep rechts voor de camera, knoppen E / SPRINT / GAS / REM. Laptop en gsm zitten in dezelfde kamer als ze dezelfde code gebruiken.

## Besturing
WASD/pijltjes, Shift sprint, E interactie (winkels, auto in/uit), Enter chat, muis slepen = camera, Spatie = handrem.

## Economie
Start: €0. Verdien geld bij McDonald's (bezorging, €80), stort/neem op bij de bank, koop auto's en kleding. Alles staat server-side in `data.json` (account = naam + pincode).

## Update 2
- Nieuwe personages: Mattizzz, Henri de Marezz, Arthur. Showroom met podium en spot op het startscherm.
- Springen (Spatie / SPRING), hurken (C of Ctrl).
- Winkels binnengaan (E bij de gele zuil): dealer, kledingwinkel, McDonald's, bank. Aankopen doe je bij de toonbank, deur = E bij de groene deur.
- Bankoverval: in de bank bij de kluis (rechts) E drukken, 6 s wachten, E opnieuw. Cooldown 10 min (server). Wanted ★ 3→4; politie achtervolgt je buiten; ga binnen of verdwijn en de sterren dalen elke 40 s. Word je gepakt: 30% boete.

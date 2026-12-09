# Changelog

## 0.3.2 — Arcade Update

### GameZone
- Kept Click Rush and added an end screen with score, personal record, Play Again and View Record.
- Replaced Memory Grid with a playable Snake game.
- Replaced Number Sprint with a playable Traffic Light reaction game.
- Snake and Traffic Light both use three lives.
- Added separate personal-best records for all three games, saved locally.
- Added start, tap, food, life-loss, correct, mistake, record and game-over sound effects via Web Audio.
- Added separate Music and SFX toggles in GameZone.
- Added responsive game cards, game stages, Snake canvas styling, directional controls and traffic-light states.
- Added scroll-to-game-stage after choosing a game.

### Audio
- Included the user's supplied lounge/elevator music track.
- Renamed it to `assets/audio/boss-buffer-office-lounge.mp3` without changing the audio content.
- Music begins after the Start Day user click and loops in the background.

### UI fixes
- Fixed the welcome-card green-dot CSS selector so it no longer constrains the adjacent status text to a 7px-wide box.
- Improved text wrapping and mobile layouts for GameZone game cards.

### Retained
- Daily shift, task HUD, email and maths assignments, daily summary, bilingual menu, OfficeOS windows and 3D office controls from 0.3.1.

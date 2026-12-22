# Eclipse Oath: Focus Siege

**Your Focus Is Your Greatest Weapon.**

## The Problem
During exam season and deep-work sprints, constant phone notifications, endless video feeds, and hostel noise pull students out of focus. **Eclipse Oath: Focus Siege** turns uninterrupted study sessions into tangible RPG progression—rewarding discipline and penalizing tab-switching distractions.

## How It Works
1. **Kingdom** — Review your Sanctum stats, gold, packs, and quick-start guide.
2. **Focus Reward** — Start a 5–60 minute focus ritual (or **10-second Demo Mode**) without leaving or minimizing the tab.
3. **Summoning** — Tear open earned card packs with luck, pity, and rarity guarantees.
4. **Collection & Team Builder** — Inspect heroes/supports, upgrade hero levels with gold, buy support cards in the Shop, and assemble a 3-hero + 3-support Vanguard.
5. **Focus Siege** — Deploy your Vanguard into automatic 5-stage battles against manifestations of procrastination.

## Features
- **Scaled Focus Rewards**: Longer focus sessions award larger packs (10 to 43 cards) and higher rarity guarantees, plus a **10-second Demo Mode** for quick testing.
- **Anti-Cheat Tab Detection**: Switching tabs or minimizing the window during a focus ritual immediately triggers *"Distracted! Session failed"*.
- **26 Cards Across 5 Factions**: 20 Heroes (`Humans`, `Elementals`, `Demons`, `Angels`, `Urban Legends`) + 6 Support Cards (`Staff`, `Sword`, `Grimoire`) with class-matched 2× bonuses.
- **Cinematic Pack Opening**: Drag-to-tear or click-to-open packs, 3D card tilt & flip, particle bursts, procedural Web Audio SFX (with persistent mute toggle), and LocalStorage state persistence across refreshes.
- **2× Counter System & Automatic Battles**: Speed-order initiative, active/passive abilities, healer AI, 5 stages (`Reel Wraith`, `Notification Imp`, `5 More Minutes Goblin`, `Hostel Noise Banshee`, `Noctharos`), Pause, 1×/2×/3× Speed, and Skip.
- **Gold Economy**: Earn gold from Siege victories to upgrade hero levels (`100 × level`, up to Lv.10) or purchase Support cards in the Collection Shop.

## How to Play
1. Open the app and follow the 5-step guide on the **Kingdom** dashboard.
2. Go to **Focus Reward** and run **10-second Demo Mode** (keep the tab active!).
3. Open **Summoning**, confirm your pack, tear it open, and reveal your cards.
4. Open **Collection**, click **+ Add Hero** to assign up to 3 heroes (and optional Support cards), and click any card or `i` button to view its Ability Bar.
5. Open **Siege** and click **Start Battle** on Stage 1.

## How to Run Locally & Deploy
No build step is required—the app runs directly from `index.html`:

```bash
# Python 3
python -m http.server 4173

# or Node.js
npx serve .
```

Then open `http://localhost:4173` in your browser.  
For **GitHub Pages** or **Netlify**, upload the repository root (`index.html`, `README.md`, `src/`, and `assets/`)—all paths are relative and case-exact.

## Credits
Built for **Eclipse Oath: Focus Siege** using vanilla HTML5, CSS3, ES6+ JavaScript, Canvas 2D, and Web Audio API.

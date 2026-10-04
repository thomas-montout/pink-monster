# Pink Monster

Petit jeu de plateforme 2D en pixel art, fait avec [Phaser 3](https://phaser.io/). Guide le Pink Monster à travers le niveau, ramasse les pièces et touche le drapeau le plus vite possible.

![Capture du jeu : le panneau des commandes à gauche, le niveau à droite](docs/screenshot.png)

## Jouer

Le jeu tourne dans le navigateur, sans installation ni build. Il doit simplement être servi par un serveur local : si tu ouvres `index.html` directement (`file://`), le navigateur bloque le chargement des images.

- **Avec VS Code** : installe l'extension Live Server, puis clic droit sur `index.html` → *Open with Live Server*. Le port 5501 est déjà réglé dans `.vscode/settings.json`.
- **En ligne de commande** :

  ```sh
  python -m http.server 8000
  ```

  puis ouvre <http://localhost:8000>.

Il faut une connexion Internet : Phaser et la police du titre sont chargés depuis un CDN.

## Commandes

| Touche | Action |
| --- | --- |
| ← → | Se déplacer |
| ↑ | Sauter (appuie une 2ᵉ fois en l'air pour un double saut) |
| Maj | Dash |
| A | Attaque |
| S | Lancer un rocher |
| Entrée | Commencer / rejouer |

## Fonctionnalités

- Un niveau de 5 écrans de large, avec une caméra qui suit le joueur et un fond en parallaxe sur 6 calques
- 24 pièces à ramasser, dont certaines en hauteur
- Des plateformes fixes et des plateformes mobiles qui transportent le joueur
- Double saut, dash, attaque et lancer de rochers
- Un chrono, un écran de départ et un écran de fin avec le temps et les pièces ramassées

## Modifier le niveau

Le parcours est décrit dans l'objet `LEVEL`, en haut de `script.js` :

| Champ | Contenu |
| --- | --- |
| `width` | Largeur du niveau, en pixels |
| `playerStart` | Position de départ du joueur |
| `platforms` | Plateformes fixes : `[x, y]` du centre |
| `movingPlatforms` | Plateformes mobiles : position, bornes `minX` / `maxX` de l'aller-retour et vitesse |
| `coins` | Pièces : `[x, y]` |
| `finishX` | Position du drapeau d'arrivée |

Quelques repères pour placer les éléments : le sol est à `y = 558`, un saut monte d'environ 165 px et un double saut d'environ 300 px.

## Structure

```
index.html       Page : panneau des commandes et conteneur du jeu
styles.css       Décor de la page (fond rose, panneau, bouton Start)
script.js        Le jeu : niveau, physique, contrôles, HUD
assets/sprites/  Sprites du Pink Monster et calques du fond
docs/            Capture d'écran du README
```

## Crédits

- Sprites du Pink Monster : pack gratuit *Tiny Hero Sprites* de [CraftPix](https://craftpix.net)
- Fonds de ciel : pack gratuit de [CraftPix](https://craftpix.net)
- Police du titre : [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P)

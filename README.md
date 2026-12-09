<div align="center">

<img src=".github/assets/banner-light.svg#gh-light-mode-only" alt="VPS Admin client | Tous tes serveurs, depuis le téléphone" width="100%">
<img src=".github/assets/banner-dark.svg#gh-dark-mode-only" alt="VPS Admin client | Tous tes serveurs, depuis le téléphone" width="100%">

<br>
<br>

<a href="https://vuejs.org"><img src="https://img.shields.io/badge/Vue_3-4F378B?style=for-the-badge&logo=vuedotjs&logoColor=D0BCFF" alt="Vue 3"></a>
<a href="https://m3.material.io"><img src="https://img.shields.io/badge/Material_You-4F378B?style=for-the-badge&logo=materialdesign&logoColor=D0BCFF" alt="Material You"></a>
<a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-4F378B?style=for-the-badge&logo=vite&logoColor=D0BCFF" alt="Vite"></a>
<a href="https://caddyserver.com"><img src="https://img.shields.io/badge/Caddy-4F378B?style=for-the-badge&logo=caddy&logoColor=D0BCFF" alt="Caddy"></a>
<a href="https://www.docker.com"><img src="https://img.shields.io/badge/Docker-4F378B?style=for-the-badge&logo=docker&logoColor=D0BCFF" alt="Docker"></a>

<img src="https://img.shields.io/badge/app-PWA-633B48?style=flat-square&logo=pwa&logoColor=white" alt="PWA">
<img src="https://img.shields.io/badge/serveurs-plusieurs-4F378B?style=flat-square" alt="Plusieurs serveurs">
<img src="https://img.shields.io/badge/backend-aucun-4A4458?style=flat-square" alt="Aucun backend">
<img src="https://img.shields.io/badge/hors_ligne-copies_par_serveur-633B48?style=flat-square" alt="Copies hors ligne par serveur">
<img src="https://img.shields.io/badge/tests-5_web-0cce6b?style=flat-square" alt="Tests">

<br>
<br>

<b>
<a href="#preview">Aperçu</a> ·
<a href="#features">Fonctionnalités</a> ·
<a href="#install">Installation</a> ·
<a href="#security">Sécurité</a> ·
<a href="#stack">Stack</a> ·
<a href="#dev">Développement</a>
</b>

</div>

<br>

> **VPS Admin client** est l'application du téléphone de [VPS Admin](https://github.com/beedywool-vibecoded/vps-admin) :
> une **PWA** qui se connecte à **plusieurs serveurs** à la fois et en change d'un geste. Elle remplace l'ancienne
> application Android (Flutter) et reprend **toutes les pages du panel** : vue d'ensemble, apps, assistant, scripts,
> services, proxy, conteneurs, sécurité, mises à jour, sauvegardes et réglages. **Il n'y a pas de backend** : les
> serveurs et leurs jetons restent sur le téléphone.
>
> C'est aussi **le panel web de VPS Admin** : une seule app, deux builds à partir des mêmes pages. `bun run build`
> donne ce client multi-serveurs, `bun run build:panel` le panel que chaque agent embarque (un seul serveur, sa
> propre origine, session par cookie et passkey). VPS Admin construit le panel depuis une version épinglée de ce repo.

<br>

<a name="preview"></a>
<img src=".github/assets/section-preview-light.svg#gh-light-mode-only" alt="01 | Aperçu" width="100%">
<img src=".github/assets/section-preview-dark.svg#gh-dark-mode-only" alt="01 | Aperçu" width="100%">

<table>
<tr>
<th>Vue d'ensemble d'un serveur</th>
<th>Material You, couleur Teal en thème clair</th>
</tr>
<tr>
<td><img src=".github/assets/screens/overview-dark.webp" alt="CPU, mémoire, disque, conteneurs, graphique d'utilisation, sécurité et mises à jour"></td>
<td><img src=".github/assets/screens/overview-light.webp" alt="La même vue en thème clair avec une couleur de base teal"></td>
</tr>
<tr>
<th>Changer de serveur</th>
<th>Réglages de l'application : serveurs appairés</th>
</tr>
<tr>
<td><img src=".github/assets/screens/switcher.webp" alt="Le menu des serveurs ouvert dans la barre du haut : Paris, Lyon, Backups"></td>
<td><img src=".github/assets/screens/settings-app.webp" alt="Apparence, liste des serveurs avec renommer, déplacer et retirer, verrou de l'application"></td>
</tr>
<tr>
<th>Sécurité</th>
<th>Apps</th>
</tr>
<tr>
<td><img src=".github/assets/screens/security.webp" alt="Score de sécurité, points à corriger et ports ouverts"></td>
<td><img src=".github/assets/screens/apps.webp" alt="Déployer depuis GitHub"></td>
</tr>
</table>

<div align="center">
<img src=".github/assets/screens/m-add.webp" alt="Premier lancement : appairer un serveur avec son code" width="30%">
<img src=".github/assets/screens/m-overview.webp" alt="La vue d'ensemble sur un téléphone" width="30%">
<img src=".github/assets/screens/m-switcher.webp" alt="Le menu des serveurs sur un téléphone" width="30%">
</div>

<br>

<a name="features"></a>
<img src=".github/assets/section-features-light.svg#gh-light-mode-only" alt="02 | Fonctionnalités" width="100%">
<img src=".github/assets/section-features-dark.svg#gh-dark-mode-only" alt="02 | Fonctionnalités" width="100%">

<table>
<tr>
<td width="50%" valign="top">

**Plusieurs serveurs**

- Appairage avec le code de `sudo vps-admin pair`, ton nom et celui de l'appareil
- Menu des serveurs dans la barre du haut, point vert quand le serveur répond en direct
- Renommer, réordonner, retirer ; appairer à nouveau remplace le jeton
- Révoquer ce téléphone dans les réglages d'un serveur le retire aussi de la liste

</td>
<td width="50%" valign="top">

**Tout le panel**

- Vue d'ensemble en direct, graphique d'utilisation, alertes
- Apps : déploiements GitHub, journaux, variables, builds, domaines
- Assistant IA avec approbation de chaque action
- Scripts, services, proxy, conteneurs, sécurité, mises à jour, sauvegardes

</td>
</tr>
<tr>
<td valign="top">

**Hors ligne**

- Les dernières réponses de chaque serveur sont gardées, séparément
- Icône `cloud_off` rouge dans la barre du haut, et une note rouge sur la page

</td>
<td valign="top">

**Material 3 Expressive**

- Material You (couleur de base), thème clair, sombre ou système
- Formes, ressorts et pliages du [kit commun](https://github.com/beedywool-vibecoded/kit)
- Thème partagé par le [Launcher](https://github.com/beedywool-vibecoded/launcher)

</td>
</tr>
</table>

<br>

<a name="install"></a>
<img src=".github/assets/section-install-light.svg#gh-light-mode-only" alt="03 | Installation" width="100%">
<img src=".github/assets/section-install-dark.svg#gh-dark-mode-only" alt="03 | Installation" width="100%">

**1. Héberger le client.** Un conteneur Caddy qui ne sert que des fichiers statiques :

```sh
git clone https://github.com/beedywool-vibecoded/vps-admin-client && cd vps-admin-client
cp .env.example .env            # BIND, PORT, LAUNCHER_ORIGIN
docker compose up -d --build    # puis un reverse proxy HTTPS vers BIND:PORT
```

Rien à faire sur les serveurs, comme avec l'ancienne app Android : il leur faut seulement VPS Admin 0.6 ou plus
récent (la mise à jour automatique s'en charge).

**2. Appairer.** Sur le serveur, `sudo vps-admin pair` affiche un code valable 10 minutes. Dans le client,
**Ajouter un serveur** : l'adresse du panel, le code, ton nom et celui de l'appareil. Installe ensuite le client
sur l'écran d'accueil depuis le navigateur.

<br>

<a name="security"></a>
<img src=".github/assets/section-security-light.svg#gh-light-mode-only" alt="04 | Sécurité" width="100%">
<img src=".github/assets/section-security-dark.svg#gh-dark-mode-only" alt="04 | Sécurité" width="100%">

- **Rien ne passe par l'hébergeur du client** : il ne sert que des fichiers. Chaque requête part du téléphone vers
  son serveur, avec le **jeton d'appareil** de ce serveur (`Authorization: Bearer`), jamais de cookie.
- Le serveur n'accepte les requêtes d'une autre origine qu'avec un jeton d'appareil (et l'appairage), sans
  `Access-Control-Allow-Credentials` : une page tierce ne peut ni utiliser une session du panel ni lire quoi que ce soit sans jeton.
- Chaque appareil apparaît dans les réglages du serveur, avec son propriétaire ; le révoquer coupe l'accès tout de suite.
- **Verrou de l'application** : code PIN ou biométrie. Un code oublié **efface tous les serveurs** et leurs copies
  hors ligne du téléphone.
- CSP stricte : scripts du client seulement, `connect-src https:` pour joindre les serveurs, pas de CDN
  (polices et icônes auto-hébergées), `frame-ancestors` limité au Launcher.

<br>

<a name="stack"></a>
<img src=".github/assets/section-stack-light.svg#gh-light-mode-only" alt="05 | Stack" width="100%">
<img src=".github/assets/section-stack-dark.svg#gh-dark-mode-only" alt="05 | Stack" width="100%">

| Partie      | Choix                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| Interface   | Vue 3, Vue Router, TypeScript, Vite                                                                  |
| Design      | Material 3 Expressive, Material You (`@material/material-color-utilities`), Material Symbols Rounded |
| Données     | `localStorage` (serveurs, jetons, réglages), service worker (copies hors ligne par serveur)          |
| Temps réel  | Server-sent events lus avec `fetch` (pour envoyer le jeton)                                          |
| Hébergement | Caddy dans Docker, fichiers statiques                                                                |
| Serveurs    | [VPS Admin](https://github.com/beedywool-vibecoded/vps-admin) 0.6 ou plus récent                     |

<br>

<a name="dev"></a>
<img src=".github/assets/section-dev-light.svg#gh-light-mode-only" alt="06 | Développement" width="100%">
<img src=".github/assets/section-dev-dark.svg#gh-dark-mode-only" alt="06 | Développement" width="100%">

```sh
cd web && bun install && bun run dev      # le client, Vite sur :5173
cd web && bun run build && bun run test       # types, build du client (dist/), tests
cd web && bun run build:panel             # le panel de l'agent (dist-panel/)
cd web && bun run dev:panel               # le panel, /api envoyé à un agent local sur :7171
```

Pour tester contre un vrai serveur, lance l'agent VPS Admin en local, puis `vps-admin pair -config dev.json`
et appaire `http://localhost:7171`.

<details>
<summary><b>Une app, deux builds</b></summary>

<br>

| Build  | Commande              | Serveurs                         | Connexion                                        |
| ------ | --------------------- | -------------------------------- | ------------------------------------------------ |
| Client | `bun run build`       | plusieurs, appairés, sélecteur   | jeton d'appareil (Bearer), verrouillage de l'app |
| Panel  | `bun run build:panel` | un seul : celui qui sert la page | cookie de session + en-tête anti-CSRF, passkey   |

Les pages sont les mêmes. Ce qui diffère tient dans `web/src/lib/mode.ts` (le mode), `lib/connection.ts`
(ce que porte chaque requête), `lib/servers.ts` (un seul serveur dans le panel), `lib/panelAuth.ts` et
`lib/passkey.ts` (la connexion du panel), plus quelques tests `PANEL` dans `router.ts`, `main.ts`, `App.vue`
et les réglages. Le panel a sa page de connexion (`views/LoginView.vue`), le client sa page d'appairage
(`views/AddServerView.vue`).

Une page se change ici, une seule fois, pour les deux. Pour la livrer dans le panel : un tag `vX.Y.Z` ici, puis
dans VPS Admin `tools/build-panel.sh --pin vX.Y.Z` (il épingle le tag et son commit dans `web/panel.pin`).

</details>

<details>
<summary><b>Icônes et visuels</b></summary>

<br>

- `cd web && bun run icons` après avoir ajouté un nom dans `web/src/icons.ts`.
- `node tools/build-app-icons.mjs` pour le favicon et les icônes PWA.
- `python3 tools/readme-assets.py <dossier de captures>` reconstruit les visuels de ce README.
- L'interface commune (cadre, composants, styles, service worker) vient du kit [`@beedywool/kit`](https://github.com/beedywool-vibecoded/kit) ; ses règles de design sont dans son [docs/design.md](https://github.com/beedywool-vibecoded/kit/blob/main/docs/design.md), le partage du thème dans [docs/theme-sharing.md](docs/theme-sharing.md).

</details>

<br>

<img src=".github/assets/footer-light.svg#gh-light-mode-only" alt="beedywool.com" width="100%">
<img src=".github/assets/footer-dark.svg#gh-dark-mode-only" alt="beedywool.com" width="100%">

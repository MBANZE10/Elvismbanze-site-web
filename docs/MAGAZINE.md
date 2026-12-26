# ELVIS MBANZE TECH MAGAZINE : guide de mise en place

## Contenu du lot

- `index.html` : votre accueil, avec **une seule modification** (le bouton). Voir `docs/modification-accueil.diff`.
- `sitemap.xml` : votre plan du site, avec les 10 pages du magazine ajoutées. Vos lignes existantes sont inchangées.
- `magazine/` : le magazine public. 12 pages HTML, `css/magazine.css`, `js/config.js`, `js/core.js`, `js/magazine.js`, et `images/covers/` (9 illustrations originales).
- `administration/` : l'administration privée (`index.html`, `admin.js`, `admin.css`).
- `supabase/schema.sql` : la base de données et ses règles de sécurité.
- `supabase/functions/fetch-feeds/` : la veille RSS (facultative).

Les fichiers `style.css` et `script.js` de l'accueil ne sont ni lus ni modifiés par le magazine.

## Accueil : ce qui change

Le bouton « Découvrir mon parcours » devient « Elvis Magazine » et pointe vers `magazine/index.html`. Sa classe `btn` est conservée, donc son apparence aussi.

Conséquence : `parcours.html` n'est plus accessible depuis l'accueil, car le menu à trois traits n'y mène pas. Le menu « Mon espace personnel » du magazine garde ces pages accessibles (`parcours.html`, `competences.html`, `apropos.html`, `projets.html`, `publications.html`, `vision.html`, `contact.html`). Ces pages existent toutes dans votre dépôt (vérifié). Si vous en renommez une, corrigez la liste `SPACE` en haut de `magazine/js/magazine.js`.

## Composition du magazine

L'idée : comprendre l'essentiel en quelques secondes, et n'ouvrir les détails que si l'on veut.

- **Accueil** : un grand « À la une » (le contenu coché « à la une » dans l'administration, sinon le plus récent), les trois dernières publications à côté, puis **« Explorer le magazine »** : sept onglets (Actualités, Articles, Apprendre, Vidéos, Innovation, Ressources, Agenda) qui montrent quatre cartes à la fois. Un onglet vide n'apparaît pas. La plateforme Christmas clôt la page. Environ 1,6 écran sur ordinateur et 2 sur téléphone.
- **Cartes** : image, titre court, deux lignes de description, bouton (« Lire l'article », « Regarder », « Consulter »…). Toute la carte est cliquable.
- **Rubriques** : une grande carte en tête, puis une grille de 9 ; catégories en pastilles ; recherche ; pagination. Sur téléphone, les cartes deviennent compactes (une image et un titre par ligne).
- **Lecture** : couverture, fil d'Ariane, date et catégorie, texte à largeur maîtrisée, barre de progression, images légendées, « À lire aussi » et boutons de retour.
- **Couleurs par rubrique** : actualités bleu, articles ambre, tutoriels vert, formations violet, vidéos rouge, innovation cyan, ressources magenta, agenda vert olive. L'identité générale (marine, bleu, ambre) ne change pas.
- **Animations discrètes** : apparition douce des cartes, zoom léger de l'image au survol, fondu entre les onglets, transition entre pages sur les navigateurs récents. Tout est désactivé pour les personnes qui préfèrent moins d'animations.
- **Texte et images** : dans l'éditeur, une image seule sur sa ligne (`![légende](https://…)`) devient une figure avec légende.
- **Articles populaires** : le magazine ne mesure pas encore les visites ; l'onglet « Articles » montre donc les plus récents, sans prétendre à une popularité.

## Visuels

- Neuf illustrations originales (SVG, légères, sans droit d'auteur à gérer) habillent le magazine : actualités, articles, tutoriels, formations, vidéos, innovation, ressources, agenda, et la plateforme Christmas.
- Elles servent d'**image par défaut** quand un contenu n'a pas de couverture, et d'illustration d'en-tête sur chaque page de rubrique (ordinateur et tablette).
- Pour une vraie photo, ajoutez une *Image de couverture* au contenu dans l'administration : elle remplace l'illustration. Utilisez des photos dont vous avez les droits (les vôtres, ou sous licence libre avec mention de la source).

## Plateforme Christmas

Votre page `https://mbanze10.github.io/Christmas-elvismbanze-/` apparaît à trois endroits du magazine, toujours dans un nouvel onglet :

- une bannière sous l'article à la une, sur l'accueil du magazine ;
- une entrée « Christmas & New Year 2027 » dans le menu « Mon espace personnel » ;
- un lien dans le pied de page.

Le texte de la bannière reprend la description de votre propre page. Après le Nouvel An, ou pour changer le texte ou le lien, modifiez la constante `NOEL` en haut de `magazine/js/magazine.js` ; mettez `const NOEL = null;` pour tout retirer d'un coup. L'accueil principal du site n'est pas touché.

## Déploiement

Votre workflow `.github/workflows/deploy.yml` publie tout le dépôt à chaque push sur `main` : `magazine/` et `administration/` seront en ligne sans réglage. `supabase/` et `docs/` seront publiés aussi ; ils ne contiennent aucun secret. Si vous préférez ne pas les rendre publics, gardez-les hors du dépôt.

## Installation

1. **Sauvegarde** : créez une branche `backup-avant-magazine` dans votre dépôt avant de copier quoi que ce soit.
2. **Supabase** : créez un projet gratuit sur supabase.com.
3. **Base** : collez `supabase/migrations/20261226203927_magazine_schema.sql` dans *SQL Editor* et exécutez-la. Elle crée uniquement le schéma, les règles RLS, les index et le bucket de stockage : aucune ligne de contenu de démonstration/seed n'est ajoutée. `supabase/schema.sql` reste disponible comme script d'installation manuelle historique et décrit le même modèle. Le dépôt ne contient pas de configuration de projet/liaison Supabase CLI ; n'ajoutez pas de référence de projet avant d'avoir choisi le projet réel.
4. **Compte administrateur** :
   - désactivez l'inscription de nouveaux utilisateurs (*Authentication*, réglages de connexion) ;
   - créez votre utilisateur (*Authentication > Users > Add user*) avec un mot de passe long et unique ;
   - exécutez la dernière requête commentée de `schema.sql` avec votre adresse e-mail.
5. **Configuration du déploiement** : dans *Project Settings > API*, copiez l'URL Supabase et la clé publique `anon` (ou `publishable`). Dans GitHub, ouvrez *Settings > Secrets and variables > Actions* et créez `MAGAZINE_SUPABASE_URL` et `MAGAZINE_SUPABASE_ANON_KEY`. Le workflow génère `magazine/js/config.js` au déploiement. Ces valeurs sont publiques dans le site publié ; ne copiez jamais la clé `service_role`.
6. **Déploiement** : committez et poussez les changements sur `main` (ou `master`), ou lancez le workflow manuellement. Sans les deux secrets, le site se déploie mais le magazine indique qu'il n'est pas configuré ; si un seul secret est défini, le déploiement échoue explicitement.
7. **Développement local** : pour tester hors GitHub Pages, renseignez temporairement l'URL et la clé publique dans `magazine/js/config.js`. Ne mettez jamais de clé `service_role` dans le navigateur.
8. **Premier test** : ouvrez `/administration/`, connectez-vous, créez une catégorie puis publiez un premier article. Vérifiez ensuite son affichage dans le magazine.

### Aperçu sans base configurée

Tant que Supabase n'est pas configuré, le magazine affiche neuf contenus d'exemple locaux (article, actualité, tutoriel, formation, innovation, ressource, événement et glossaire). Un bandeau indique le mode aperçu : ces exemples ne sont ni enregistrés dans la base ni visibles dans l'administration. Dès que Supabase est configuré, le magazine utilise les contenus réels de la base.

## Utilisation

- **Publier** : *Contenus > Nouveau contenu*. « Publier ou programmer » met en ligne ; une date à venir programme la publication, sans tâche planifiée.
- **Brouillon** : « Enregistrer comme brouillon » garde le contenu invisible du public.
- **À la une** : cochez la case, le contenu apparaît en tête de l'accueil du magazine.
- **Formations** : créez la formation, puis des modules et leçons « appartenant à » elle.
- **Vidéos** : collez un lien YouTube ou Vimeo. Aucune vidéo n'est stockée dans le dépôt.
- **Texte** : Markdown simple (aide sous le champ). Une ligne vide doit suivre chaque titre.

## Veille RSS (facultative)

1. Installez la CLI Supabase, puis : `supabase functions deploy fetch-feeds --no-verify-jwt`
2. Définissez un secret long : `supabase secrets set CRON_SECRET=une-longue-valeur-secrete`
3. Planifiez l'appel (extensions `pg_cron` et `pg_net` à activer), en remplaçant les deux valeurs :

```sql
select cron.schedule('fetch-feeds', '0 */6 * * *', $$
  select net.http_post(
    url := 'https://VOTRE-PROJET.supabase.co/functions/v1/fetch-feeds',
    headers := '{"x-cron-secret": "une-longue-valeur-secrete"}'::jsonb
  );
$$);
```

4. Ajoutez vos flux dans l'onglet *Flux RSS*. Aucun flux n'est préconfiguré : choisissez des sources fiables dont la reprise est autorisée.

Les articles trouvés arrivent dans *Propositions*, avec leur lien d'origine, leur date et un extrait du flux. Vous créez un brouillon, vous le relisez, vous le publiez. Rien ne part tout seul.

## Sécurité

- Seules l'URL du projet et la clé `anon` sont publiques. La sécurité repose sur les règles RLS de `schema.sql` : le public lit uniquement le contenu publié, et seuls les comptes de la table `admins` écrivent.
- Même si quelqu'un créait un compte, il ne pourrait rien modifier sans figurer dans `admins`.
- Les textes sont échappés avant affichage ; seuls les liens `http` et `https` sont acceptés ; les vidéos sont limitées à YouTube et Vimeo.
- La page `/administration/` est publique (GitHub Pages) mais inutilisable sans compte administrateur.

## Limites connues

- **robots.txt** : votre fichier annonce encore le sitemap de l'ancien site (`mbanzeelvis2-a.github.io/elvis/`). Je ne l'ai pas modifié ; à corriger séparément.
- **Adresses** : GitHub Pages n'a pas de routes dynamiques, donc un contenu s'ouvre sur `article.html?slug=...`. Des pages statiques par article seraient possibles plus tard avec une action GitHub.
- **Référencement** : les contenus sont chargés par JavaScript, ce qui limite leur indexation par certains moteurs.
- **Statistiques** : le tableau de bord compte les contenus par état, par type et par mois. Il ne mesure pas les visites ; la balise Google Analytics de l'accueil n'est pas reprise dans le magazine.
- **Page 404** : GitHub Pages n'utilise qu'un `404.html` à la racine. Ce lot n'en ajoute pas, pour ne pas modifier le comportement de tout votre site.

## Ce qui a été testé

111 vérifications automatiques dans un vrai navigateur (Chromium), sur une copie complète de votre site avec une base Supabase simulée :

- l'accueil est identique pixel pour pixel, sauf la zone du bouton ; le menu à trois traits fonctionne toujours ;
- le bouton ouvre le magazine, et les 8 liens de « Mon espace personnel » mènent à des pages existantes ;
- les 12 pages du magazine (ordinateur et téléphone, sans défilement horizontal), la recherche, les filtres, la pagination et le glossaire ;
- les contenus en brouillon ou programmés restent invisibles du public ;
- la composition : accueil en 1,6 écran (ordinateur) et 2 écrans (téléphone), onglets au clavier, en-tête fixe, menus, rails horizontaux, cartes compactes, lecture, « À lire aussi », largeur de texte, en-tête visible à 1210, 1280 et 1366 px ;
- les visuels : toutes les images se chargent (couvertures, illustrations par défaut, en-têtes de rubrique), sans image cassée ;
- la bannière, le menu et le pied de page Christmas : bon lien, nouvel onglet, lien sécurisé ;
- l'administration : connexion, brouillon, publication, programmation, suppression, propositions, catégories, flux RSS, médiathèque, déconnexion.

**Non testé** : la connexion à un vrai projet Supabase, l'exécution réelle de `schema.sql` (donc les règles RLS réelles), l'envoi réel de fichiers et la fonction de veille RSS. Faites un essai complet après l'installation.

# Gérer les publications et ressources

L’espace « Publications & Ressources » est un catalogue statique compatible avec GitHub Pages. Son contenu est défini dans `publications.json`; les fichiers associés restent dans le dépôt, par exemple dans `image/`.

## Ajouter ou modifier une entrée

Ajoutez un objet au tableau JSON ou modifiez l’objet correspondant. Utilisez un identifiant unique composé de lettres minuscules et de tirets, un titre, une description, une image de couverture existante, une date ISO (`AAAA-MM-JJ`) si elle est connue, et un type parmi `article`, `document` ou `image`.

- `status: "published"` rend l’entrée visible; `status: "draft"` la masque sans la supprimer.
- Pour supprimer une entrée, retirez son objet du tableau; ne retirez son fichier que s’il n’est utilisé nulle part ailleurs.
- `file` doit pointer vers un fichier réellement présent. Omettez ce champ si aucun fichier ne doit être téléchargé.
- Pour un article, ajoutez `body`, un tableau de paragraphes en texte brut. Le lien « Aperçu » ouvre alors `lecture.html?id=<id>`.
- Pour un PDF, indiquez `format: "pdf"` afin de proposer l’aperçu intégré. Les autres formats affichent une indication et le téléchargement.
- Pour une image, utilisez `type: "image"` et donnez son chemin dans `file` et `cover`.
- Si la date de publication n’est pas connue, gardez `date: null`; le site l’indique clairement au lieu d’inventer une date.

Les changements peuvent être faits dans l’éditeur GitHub ou localement puis publiés avec les procédures habituelles du dépôt. Les entrées publiées et leurs fichiers sont publics, comme le reste du site. Ne placez aucune donnée privée dans ce catalogue.

## Publier en tant que propriétaire

1. Ajoutez le fichier à publier au dépôt si nécessaire, en vérifiant que vous avez le droit de le partager.
2. Ajoutez une entrée avec un `id` inédit dans `publications.json`. Gardez `status: "draft"` pour la vérifier avant publication, puis passez à `status: "published"` lorsqu’elle est prête.
3. Vérifiez la fiche dans « Publications & Ressources », puis publiez les changements du dépôt pour les rendre visibles sur le site.

Les photos personnelles ont été retirées du catalogue; cela ne supprime pas les fichiers utilisés dans les autres pages du site. Le lien vers StudyRoom est géré séparément dans `publications.html` et ne doit pas être ajouté une seconde fois dans le catalogue.

## Administration privée

GitHub Pages ne fournit ni base de données ni authentification serveur pour administrer un catalogue privé. Une interface d’administration sécurisée nécessiterait un CMS avec authentification OAuth côté serveur, ou une API/backend hébergé séparément. Aucun jeton ni secret ne doit être placé dans les fichiers JavaScript publics. Cette version utilise donc l’édition du catalogue du dépôt, sans service externe ni identifiants à gérer.

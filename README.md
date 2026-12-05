# Suivi des heures

Une petite application pour les répétiteurs qui donnent des cours à domicile et sont payés à l'heure. Le répétiteur saisit ses séances et les paiements reçus. L'application calcule ce qu'il reste à payer, archive les séances réglées et produit des rapports mensuels et annuels. Le parent consulte la situation depuis un lien, sur son téléphone.

Il n'y a ni serveur, ni compte, ni base de données : tout fonctionne dans le navigateur.

## Fonctionnement

- **Un journal, pas un compteur.** On n'enregistre que des séances (date, heures) et des paiements (date, montant). Le solde, l'archive et les rapports se recalculent à chaque affichage. Corriger une erreur ne fausse donc rien.
- **Plusieurs cours.** Un répétiteur peut suivre plusieurs élèves ou matières, chacun avec son tarif et sa date de début. Un cours peut être supprimé depuis ses réglages.
- **Archive automatique.** Les paiements règlent les séances de la plus ancienne à la plus récente. Une séance entièrement réglée passe en archive.
- **Rapports.** Le rapport mensuel est découpé en semaines (du lundi au dimanche). Le rapport annuel suit l'année scolaire, de septembre à août.
- **Lien de consultation.** Le bouton d'envoi crée un lien qui contient une photo de la situation (nom du répétiteur, numéro Mobile Money, séances, archive, totaux). Le parent l'ouvre et voit une page en lecture seule, avec un bouton « Payer » qui affiche le numéro. Le paiement se fait hors de l'application, avec l'opérateur.
- **Hors ligne et installable** sur téléphone (PWA).

## Utilisation

1. Ouvrez l'adresse de l'application (voir « Mise en ligne »).
2. Au premier lancement, renseignez votre nom, la devise, votre numéro Mobile Money et le nom associé.
3. Créez un cours (matière, tarif, date de début, prénom de l'élève si vous le souhaitez).
4. Saisissez les séances et les paiements au fil des semaines.
5. Touchez « Envoyer par WhatsApp » pour transmettre au parent le solde et le lien de consultation.

**Installer sur téléphone.** Android (Chrome) : menu ⋮, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». iPhone (Safari) : bouton Partager, puis « Sur l'écran d'accueil ».

## Vie privée et limites

- Vos données restent dans le navigateur de votre téléphone. Elles ne sont envoyées à aucun serveur et ne figurent pas dans ce dépôt.
- Le lien de consultation est une **photo à la date d'envoi**, pas une vue en direct. Après chaque semaine ou chaque paiement, envoyez un nouveau lien : il remplace l'ancien chez le parent.
- Quiconque reçoit le lien peut lire son contenu (nom, numéro de paiement, heures, prénom de l'élève). Ne le diffusez pas hors de la famille.
- Le parent ne peut rien modifier : ce qu'il voit est une copie.
- **Faites des sauvegardes.** Si le navigateur est vidé ou le téléphone perdu, l'historique disparaît. Le bouton « Sauvegarder » de l'accueil crée un fichier à garder (WhatsApp, Drive, e-mail) ; « Restaurer » le recharge, y compris sur un autre téléphone. L'accueil rappelle la date de la dernière sauvegarde.
- Sur iPhone, à notre connaissance, une page ouverte dans Safari et la même page installée sur l'écran d'accueil ne partagent pas leurs données. Installez l'application avant de saisir ou de recevoir des suivis, et utilisez-la ensuite depuis l'écran d'accueil.

## Mise en ligne avec GitHub Pages

1. Créez un dépôt (par exemple `suivi-heures`) et ajoutez-y tous les fichiers de ce dossier.
2. Dans le dépôt : Settings, puis Pages. Choisissez « Deploy from a branch », la branche `main` et le dossier `/ (root)`.
3. Après une ou deux minutes, l'application est disponible à l'adresse `https://VOTRE-NOM.github.io/suivi-heures/`.

Un autre répétiteur peut utiliser la même adresse : ses données restent sur son téléphone et ne passent jamais par vous.

## Développement

Il n'y a rien à installer. Pour tester en local, depuis le dossier du projet :

```
python -m http.server 8000
```

puis ouvrez `http://localhost:8000`. Ouvrir `index.html` directement fonctionne aussi, mais les liens de consultation générés ainsi ne sont pas utilisables par un autre téléphone.

Fichiers :

- `index.html` : les écrans (bienvenue, cours, parent).
- `style.css` : l'apparence, avec un thème sombre automatique.
- `app.js` : toute la logique, commentée ligne par ligne.
- `sw.js` et `manifest.webmanifest` : mode hors ligne et installation.

**Après une modification**, changez `VERSION` dans `sw.js` (par exemple `suivi-heures-v2`) pour que les téléphones récupèrent les nouveaux fichiers.

## Licence

MIT, voir le fichier `LICENSE`.

# Suivi des heures

Une application gratuite pour les répétiteurs qui donnent des cours à domicile et sont payés à l'heure.

Le répétiteur note ses séances et les paiements reçus. L'application calcule ce qu'il reste à payer, range les séances déjà réglées dans une archive et prépare des rapports par mois et par année. Le parent n'a rien à calculer : il ouvre un lien et consulte la situation sur son téléphone.

Elle fonctionne sans serveur, sans compte et sans publicité. Les données restent dans le téléphone de chacun.

<!-- Ajoutez ici vos captures d'écran (données fictives uniquement), par exemple :
![Écran du parent](docs/ecran-parent.png) -->

## Pour qui ?

- **Le répétiteur** qui en a assez de compter les heures dans un cahier, surtout quand des semaines sont manquées puis rattrapées.
- **Le parent** qui veut savoir en un coup d'œil combien il doit, sans faire de calcul.
- Un répétiteur peut suivre **plusieurs élèves**, chacun avec son tarif, sa matière et sa date de début. Plusieurs répétiteurs peuvent suivre le même élève, chacun avec sa propre installation.

## Essayer
Application en ligne : https://fredericbalaguema-ops.github.io/suivi-heures/

Ouvrez l'adresse de l'application dans le navigateur de votre téléphone (voir « Mise en ligne » pour obtenir la vôtre), puis installez-la sur l'écran d'accueil.

**Installer.** Android (Chrome) : menu ⋮, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». iPhone (Safari) : bouton Partager, puis « Sur l'écran d'accueil ».

## Guide du répétiteur

1. Au premier lancement, renseignez votre nom et prénom, la devise, votre numéro Mobile Money et le nom associé.
2. Créez un cours : matière, tarif par heure, date de début et, si vous le souhaitez, le prénom de l'élève.
3. Chaque semaine, saisissez les heures effectuées avec leur date. Quand un paiement arrive (Mobile Money ou espèces), saisissez-le : l'application met tout à jour.
4. Touchez « Envoyer par WhatsApp » : le parent reçoit le solde et un lien de consultation. Envoyez un nouveau lien après chaque semaine ou chaque paiement.
5. Faites une sauvegarde de temps en temps (carte « Sauvegarde » de l'accueil).

## Ce que voit le parent

Un écran en lecture seule : le reste à payer, un bouton « Payer » qui affiche votre numéro et votre nom, les séances à payer, le détail du mois semaine par semaine, l'archive des paiements et les totaux par mois. Le parent peut recevoir les suivis de plusieurs répétiteurs : son téléphone les garde dans une liste « Mes suivis ». Le paiement se fait hors de l'application, avec l'opérateur téléphonique.

## Fonctionnement

- **Un journal, pas un compteur.** On n'enregistre que des séances (date, heures) et des paiements (date, montant). Le solde, l'archive et les rapports se recalculent à chaque affichage : corriger une erreur ne fausse rien.
- **Archive automatique.** Les paiements règlent les séances de la plus ancienne à la plus récente. Une séance entièrement réglée passe en archive ; une séance réglée en partie reste visible avec son reste à payer.
- **Emploi du temps (pour le répétiteur seulement).** Chaque cours peut avoir des créneaux hebdomadaires. L'écran du cours propose les séances prévues avec un bouton « Fait » qui les enregistre en un geste, et l'accueil exporte l'emploi du temps vers l'agenda du téléphone (fichier `.ics`) avec un rappel avant chaque cours : c'est l'agenda qui sonne, pas l'application.
- **Séances annulées et rattrapages.** Un créneau annulé se marque « Annulée » et s'ajoute aux heures à rattraper. Quand une séance en contient, on l'indique à la saisie (« dont heures de rattrapage ») : le compteur « À rattraper » diminue et les rapports le signalent. L'argent n'est pas touché : seules les séances saisies sont payées.
- **Tarif figé.** Chaque séance garde le tarif en vigueur le jour de sa saisie : changer de tarif ne modifie pas l'historique.
- **Rapports.** Le rapport mensuel est découpé en semaines, du lundi au dimanche. Le rapport annuel suit l'année scolaire, de septembre à août.
- **Lien de consultation.** Le lien contient une photo de la situation, encodée après le `#` de l'adresse, partie qui n'est jamais envoyée à un serveur.

## Vie privée et limites

- Vos données restent dans le navigateur de votre téléphone. Elles ne sont envoyées à aucun serveur et ne figurent pas dans ce dépôt.
- Le lien de consultation est une **photo à la date d'envoi**, pas une vue en direct.
- Quiconque reçoit le lien peut lire son contenu (nom du répétiteur, numéro de paiement, heures, prénom de l'élève). Ne le diffusez pas hors de la famille.
- Le parent ne peut rien modifier : ce qu'il voit est une copie.
- **Faites des sauvegardes.** Si le navigateur est vidé ou le téléphone perdu, l'historique disparaît. « Sauvegarder » crée un fichier à garder (WhatsApp, Drive, e-mail) et « Restaurer » le recharge, y compris sur un autre téléphone.
- Sur iPhone, à notre connaissance, une page ouverte dans Safari et la même page installée sur l'écran d'accueil ne partagent pas leurs données. Installez l'application avant de saisir ou de recevoir des suivis.

## Questions fréquentes

**Le parent doit-il installer quelque chose ?** Non, le lien s'ouvre dans le navigateur. Installer l'application sur l'écran d'accueil est facultatif.

**Que se passe-t-il si je change de téléphone ?** Sauvegardez sur l'ancien, puis restaurez sur le nouveau avec le même fichier.

**Comment repartir de zéro ?** Sur l'accueil, le bouton « Tout effacer sur cet appareil » supprime toutes les données de l'application sur cet appareil, après une double confirmation. Un cours seul se supprime depuis ses réglages.

**Une erreur de saisie ?** Supprimez la ligne avec la croix ✕, puis ressaisissez-la. Les séances archivées se rouvrent si vous supprimez le paiement qui les avait réglées.

**Est-ce vraiment gratuit ?** Oui : l'application est libre (licence MIT) et ne dépend d'aucun service payant.

## Mise en ligne avec GitHub Pages

1. Créez un dépôt (par exemple `suivi-heures`) et ajoutez-y tous les fichiers du projet, directement à la racine.
2. Dans le dépôt : Settings, puis Pages. Choisissez « Deploy from a branch », la branche `main` et le dossier `/ (root)`.
3. Après une ou deux minutes, l'application est disponible à l'adresse `https://VOTRE-NOM.github.io/suivi-heures/`.

Plusieurs répétiteurs peuvent utiliser la même adresse : les données de chacun restent sur son téléphone et ne passent jamais par l'auteur du dépôt.

## Développement

Il n'y a rien à installer. Pour tester en local, depuis le dossier du projet :

```
python -m http.server 8000
```

puis ouvrez `http://localhost:8000`. Ouvrir `index.html` directement fonctionne aussi, mais les liens de consultation générés ainsi ne sont pas utilisables par un autre téléphone.

- `index.html` : les écrans (bienvenue, cours, parent).
- `style.css` : l'apparence, avec un thème sombre automatique.
- `app.js` : toute la logique, commentée ligne par ligne.
- `sw.js` et `manifest.webmanifest` : mode hors ligne et installation.

**Après une modification**, changez `VERSION` dans `sw.js` (par exemple `suivi-heures-v4`) pour que les téléphones récupèrent les nouveaux fichiers.

## Contribuer

Les idées et les corrections sont bienvenues : ouvrez une « issue » pour signaler un problème ou proposer une amélioration, ou une « pull request » pour la proposer directement. Pistes utiles : traduction en anglais, relecture du texte, essais sur différents téléphones.

## Licence

MIT, voir le fichier `LICENSE`.

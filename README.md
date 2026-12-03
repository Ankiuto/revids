# RéviDS

Appli de révision pour préparer ses DS : **quiz** et **fiches de révision**, 100 % hors ligne.
Les contenus s'importent depuis des fichiers `.revids` ; tout reste stocké sur le téléphone, rien n'est envoyé nulle part.

- **iPhone** (appli web) : https://ankiuto.github.io/revids/
- **Android** (APK) : [RevIDS.apk](https://ankiuto.github.io/revids/RevIDS.apk)

L'appli démarre **vide** : elle ne contient aucun DS ni aucune fiche. On ajoute les siens par import.

## Installer

### iPhone

1. Ouvrir https://ankiuto.github.io/revids/ dans **Safari** (pas un autre navigateur).
2. Bouton **Partager** (carré avec une flèche) › **Sur l'écran d'accueil** › **Ajouter**.
   Le menu Partager n'envoie rien : c'est juste là qu'Apple a rangé cette option.
3. Ouvrir RéviDS depuis l'icône une première fois avec du réseau. Ensuite elle fonctionne **hors ligne**.

### Android

1. Télécharger [RevIDS.apk](https://ankiuto.github.io/revids/RevIDS.apk) depuis le téléphone.
2. L'ouvrir ; Android demande d'autoriser l'installation depuis le navigateur (ou l'app Fichiers) : accepter pour cette fois.
3. Installer. Android 8 minimum.

> Il s'agit d'un build de débogage, non publié sur le Play Store : Play Protect peut afficher un avertissement.

## Comment ça marche

### Deux onglets

- **Quiz** : la liste des DS, avec le compte à rebours (J-n, ou l'heure le jour même) et le % maîtrisé.
- **Fiches** : les fiches de révision, marquées « À revoir » ou « Révisée ».

Sur chaque liste, trois filtres mémorisés : **Matière**, **Statut** (Tous / À faire / Fait) et **Ordre** (date croissante / décroissante).
Un DS est « fait » une fois sa date et son heure passées ; une fiche est « faite » une fois marquée révisée.

### Quiz

- 4 types de questions : **QCM**, **vrai / faux**, **réponse courte** (majuscules et accents ignorés, plusieurs réponses acceptées), **carte** à retourner (on dit soi-même si on savait).
- Questions mélangées, correction et explication après chaque réponse, **note sur 20** à la fin.
- **« Revoir mes erreurs »** relance seulement les questions ratées la dernière fois.
- On peut créer un DS et ajouter ses propres questions dans l'appli (« + Question » ou « Coller plusieurs »).

### Fiches

Une fiche affiche des blocs mis en forme : intertitres, paragraphes, définitions, listes, formules, exemples, encadrés « Attention » et tableaux.
Boutons : **Marquer comme révisée** / **À revoir**, **Partager la fiche (.revids)**, **Supprimer**.

### Importer, partager, sauvegarder

- **Importer** : onglet Quiz ou Fiches › « Importer… · Sauvegarder » › choisir un ou plusieurs fichiers `.revids` (ou coller leur contenu).
  Sur iPhone, enregistrer d'abord le fichier dans l'app **Fichiers**.
- **Partager** un DS ou une fiche : bouton sur sa page, crée un fichier `.revids`.
- **Sauvegarder** : « Exporter une sauvegarde » crée un fichier `revids-sauvegarde-AAAA-MM-JJ.json` (DS, questions, notes et fiches), à garder sur Drive, par mail… Il se réimporte par le même bouton, aussi d'un téléphone à l'autre (Android ↔ iPhone).

> Les données sont **uniquement sur le téléphone**. Supprimer l'appli (ou les données de Safari pour ce site) efface tout : exporter une sauvegarde avant.

## Format des fichiers `.revids`

Du JSON en UTF-8. Un fichier = un DS **ou** une fiche.

### DS (quiz)

```json
{
  "format": "revids/1",
  "ds": { "titre": "Maths – Numération", "matiere": "Maths", "date": "2026-12-10", "heure": "08:00" },
  "questions": [
    { "type": "qcm", "question": "FF en hexadécimal vaut ?", "choix": ["240", "255", "256"], "bonne": 1, "explication": "15 × 16 + 15 = 255" },
    { "type": "vf", "question": "Un nombre binaire qui finit par 0 est pair.", "reponse": true },
    { "type": "courte", "question": "1011 en binaire vaut ?", "reponse": "11|onze" },
    { "type": "carte", "question": "Méthode décimal → binaire ?", "reponse": "Divisions successives par 2, restes lus de bas en haut." }
  ]
}
```

- `qcm` : `choix` + `bonne` = index de la bonne réponse, **à partir de 0**.
- `vf` : `reponse` = `true` ou `false`.
- `courte` : `reponse`, variantes acceptées séparées par `|`.
- `carte` : `reponse` = le dos de la carte.
- `explication` : facultative. `heure` : facultative (`HH:MM`).
- Même titre et même date qu'un DS existant : les questions sont **ajoutées** au DS, sans doublon.

### Fiche de révision

```json
{
  "format": "revids/1",
  "type": "fiche",
  "fiche": { "titre": "Hub, switch, routeur", "matiere": "Réseau", "chapitre": "Équipements", "date": "2026-12-03" },
  "blocs": [
    { "type": "titre", "texte": "Les trois équipements" },
    { "type": "texte", "texte": "Ils relient des machines à des **couches OSI** différentes." },
    { "type": "definition", "terme": "Switch", "texte": "Envoie la trame vers le seul port du destinataire." },
    { "type": "liste", "items": ["Hub : couche 1", "Switch : couche 2", "Routeur : couche 3"] },
    { "type": "formule", "texte": "Nb d'hôtes = 2^(32 − masque) − 2" },
    { "type": "exemple", "texte": "Un /24 donne **254** hôtes." },
    { "type": "attention", "texte": "Un switch ne relie pas deux réseaux IP différents." },
    { "type": "tableau", "entetes": ["Équipement", "Couche"], "lignes": [["Hub", "1"], ["Routeur", "3"]] }
  ]
}
```

- `"type": "fiche"` est obligatoire : sans lui, le fichier est lu comme un DS.
- `exemple` et `attention` acceptent un `titre` facultatif.
- Seul `**gras**` est interprété (sauf dans `formule`) ; le HTML s'affiche tel quel.
- Même titre et même matière qu'une fiche existante : la fiche est **remplacée**.

## Technique

- Une seule page HTML/CSS/JS, sans dépendance ni serveur. Le même code sert l'appli web et l'APK Android ([Capacitor](https://capacitorjs.com/)).
- Version web : `manifest.webmanifest` + service worker (`sw.js`) qui met toute l'appli en cache pour l'usage hors ligne.
- Données : `localStorage` du navigateur ou de l'appli.
- Polices : Bricolage Grotesque et Atkinson Hyperlegible, sous licence SIL Open Font License 1.1.

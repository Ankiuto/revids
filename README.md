# RéviDS

Appli de révision pour préparer ses DS : **quiz**, **fiches de révision** et **calendrier des DS**, 100 % hors ligne.
Les contenus s'importent depuis des fichiers `.revids` ; tout reste stocké sur le téléphone, rien n'est envoyé nulle part.

- **iPhone** (appli web) : https://ankiuto.github.io/revids/
- **Android** (APK) : [RevIDS.apk](https://ankiuto.github.io/revids/RevIDS.apk)

L'appli démarre **vide** : elle ne contient aucun quiz, aucune fiche ni aucun DS. On ajoute les siens par import.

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

### Trois onglets

- **Quiz** : les quiz (ensembles de questions), avec le % maîtrisé et le compte à rebours du prochain DS relié.
- **Fiches** : les fiches de révision, marquées « À revoir » ou « Révisée ».
- **Calendrier** : les vrais DS (et oraux, rendus…), en vue mois avec un point de couleur par matière, puis la liste « À venir » avec le compte à rebours (J-n, ou l'heure le jour même). Les DS passés sont repliés dans « Passés ».

Sur les listes Quiz et Fiches, trois filtres mémorisés : **Matière**, **Statut** (Tous / À faire / Fait) et **Ordre** (date croissante / décroissante).
Un quiz est « fait » quand tous ses DS reliés sont passés (sans DS relié : dès qu'il a été lancé une fois) ; une fiche est « faite » une fois marquée révisée.

### Quiz

- 4 types de questions : **QCM**, **vrai / faux**, **réponse courte** (majuscules et accents ignorés, plusieurs réponses acceptées), **carte** à retourner (on dit soi-même si on savait).
- Questions mélangées, correction et explication après chaque réponse, **note sur 20** à la fin.
- **« Revoir mes erreurs »** relance seulement les questions ratées la dernière fois.
- On peut créer un quiz et ajouter ses propres questions dans l'appli (« + Question » ou « Coller plusieurs »). Un quiz a un titre, une matière, un chapitre et une date facultative (pour l'ordre de la liste).
- **Répétition espacée** (boîtes de Leitner) : une bonne réponse fait monter la question d'une boîte, une erreur la renvoie en boîte 1 pour le lendemain. Intervalles : J+1, J+3, J+7, J+14, J+30. L'accueil affiche « N questions à revoir aujourd'hui » avec un bouton pour les réviser.
- **Quiz mixte** : mélange les questions de plusieurs quiz. Au choix : la matière (ou toutes), la source (toutes les questions / à revoir aujourd'hui / mes erreurs) et le nombre (10, 20, 30, toutes).
- **Mode examen** (quiz ou quiz mixte) : chrono (1 minute par question par défaut), pas de correction avant la fin, pas de retour en arrière. Les cartes sont exclues (auto-évaluation) et les questions sans réponse comptent fausses. À la fin : note sur 20 et revue des erreurs avec les explications. La note est marquée ⏱ dans l'historique.
- **Recherche** en haut des listes Quiz et Fiches : titres, matières, chapitres et texte des questions et des fiches, sans tenir compte des accents ni des majuscules. Sur l'onglet Quiz, les questions trouvées s'affichent avec leur quiz.

### Modes de jeu, XP et boutique

Sur l'accueil de l'onglet Quiz :

- **Défi du jour** : 10 questions choisies chaque jour (les questions à revoir et les matières qui ont un DS proche d'abord), avec des pièces en bonus.
- **Modes de jeu** : *Réviser 5 min* (10 questions prioritaires, 30 s chacune), *QCM chrono* (20 s par question), *Flashcards* (tu te notes : raté, dur, facile), *Texte à trous*, *Association* (relier terme et définition, chrono lancé), *Survie* (questions sans fin, 3 vies), *Vrai/faux éclair* (un maximum de bonnes réponses en 60 s).
- **Boss de chapitre** (page d'un DS à venir) : tes erreurs et les questions les plus dures, en mode examen ; 14/20 pour le battre.
- **Duel contre ton fantôme** (page d'un quiz) : rejoue le quiz contre ta partie précédente, affichée en direct.

Chaque partie donne une **note sur 20**, de l'**XP** (niveaux) et des **pièces** ; réviser chaque jour fait monter ta **série** 🔥.
Les pièces s'échangent dans la **boutique** (appui sur 🪙) contre des **thèmes** pour l'appli (Surligneur, Cahier à carreaux, Tableau noir, Nuit d'encre, Néon, Verre rose) et des protections de série.
Tout est calculé et gardé sur le téléphone, et voyage dans la sauvegarde.

### Fiches

Une fiche affiche des blocs mis en forme : intertitres, paragraphes, définitions, listes, formules, exemples, encadrés « Attention » et tableaux.
Boutons : **Marquer comme révisée** / **À revoir**, **Modifier la fiche** (titre, matière, chapitre, date), **Partager la fiche (.revids)**, **Supprimer**.
Une fiche peut contenir des **images** (appui pour agrandir).

Une fiche et un quiz de même matière et même chapitre sont liés : la fiche propose « S'entraîner sur ce chapitre », le quiz propose « Voir la fiche ».

### Calendrier et liens DS ↔ quiz / fiches

- **« + DS »** : titre, type (DS, Oral, Rendu…), matière, chapitre, date, heure, note. Un DS se modifie et se supprime depuis sa page ; la suppression multiple marche aussi ici.
- **Liens automatiques** : un DS est relié aux quiz et aux fiches de même matière et même chapitre (accents et majuscules ignorés). Un DS sans chapitre est relié à tout ce qui a la même matière.
- **Liens manuels**, en plus : page d'un DS › « Relier un quiz / une fiche » (liste à cocher, filtrée sur la matière du DS, avec « Toutes les matières » et la recherche) ; page d'un quiz ou d'une fiche › « Relier à un DS ».
- Chaque lien affiche son origine (**auto** ou **manuel**) et un bouton **Retirer**. Un lien auto retiré ne revient pas.
- Page d'un DS : ouvrir une fiche, lancer un quiz, ou lancer un **quiz mixte sur tous les quiz reliés**.
- Pages d'un quiz et d'une fiche : « Prochain DS : CEJM, le 15/12 à 8 h » et la liste des DS reliés.
- Accueil de l'onglet Quiz : rappel du prochain DS dans les 7 jours, avec un bouton pour réviser ce qui y est relié.
- Dans tous les formulaires, la matière et le chapitre proposent les valeurs déjà utilisées (on peut toujours en taper une nouvelle) : moins de fautes qui cassent les liens.

### Importer, partager, sauvegarder

- **Importer** : « Importer… · Sauvegarder » › choisir un ou plusieurs fichiers `.revids` (ou coller leur contenu).
  Sur iPhone, enregistrer d'abord le fichier dans l'app **Fichiers**.
- **Partager** un quiz, une fiche ou tout le calendrier : bouton sur sa page, crée un fichier `.revids`.
- **Dossiers de synchro** (Android uniquement) : « Importer… › Dossiers de synchro ». Deux dossiers choisis séparément : le **dossier des quiz** (quiz et calendriers) et le **dossier des fiches** (fiches). Les fichiers `.revids` et `.json` nouveaux ou modifiés sont importés tout seuls à l'ouverture de l'appli et à chaque retour dedans. Un fichier du mauvais type est ignoré et signalé. Supprimer un fichier d'un dossier ne supprime rien dans l'appli ; les sauvegardes ne sont jamais importées automatiquement. Sur iPhone : utiliser l'import (plusieurs fichiers possibles).
- **Supprimer plusieurs éléments** : appui long sur un quiz, une fiche ou un DS (ou bouton « Sélectionner »), cocher, puis « Supprimer ». Un quiz part avec ses questions et ses notes, une fiche avec ses images ; ils sont aussi retirés des liens des DS. Le bandeau « Annuler » restaure tout pendant 6 secondes.
- **Sauvegarder** : « Exporter une sauvegarde » crée un fichier `revids-sauvegarde-AAAA-MM-JJ.json` (quiz, questions, notes, fiches, calendrier et liens), à garder sur Drive, par mail… Il se réimporte par le même bouton, aussi d'un téléphone à l'autre (Android ↔ iPhone). Les anciennes sauvegardes se réimportent toujours.

> Les données sont **uniquement sur le téléphone**. Supprimer l'appli (ou les données de Safari pour ce site) efface tout : exporter une sauvegarde avant.

## Format des fichiers `.revids`

Du JSON en UTF-8. Un fichier = un quiz, une fiche ou un calendrier (ou une liste de ceux-ci).

### Quiz

```json
{
  "format": "revids/1",
  "type": "quiz",
  "quiz": { "titre": "Maths – Numération", "matiere": "Maths", "chapitre": "Bases de numération", "date": "2026-12-10" },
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
- `explication` : facultative. `date` : facultative, sert seulement à l'ordre de la liste.
- `chapitre` : facultatif ; relie le quiz aux DS et à la fiche de même matière et même chapitre (accents et majuscules ignorés).
- Même titre et même date qu'un quiz existant : les questions sont **ajoutées** au quiz, sans doublon.
- **Ancien format** (clé `"ds"` à la place de `"quiz"`, sans `type`) : toujours accepté. S'il a une `date` (et une `heure`), le DS correspondant est aussi ajouté au calendrier, relié à ce quiz.

### Calendrier (DS en lot, facultatif)

```json
{
  "format": "revids/1",
  "type": "calendrier",
  "evenements": [
    { "titre": "DS CEJM n°2", "type": "DS", "matiere": "CEJM", "chapitre": "Le contrat", "date": "2026-12-15", "heure": "08:00", "note": "Salle B12",
      "liensQuiz": [{ "titre": "CEJM – Contrat", "matiere": "CEJM" }], "liensFiches": [{ "titre": "Le contrat", "matiere": "CEJM" }] }
  ]
}
```

- `date` obligatoire (`AAAA-MM-JJ`) ; `heure` (`HH:MM`), `type` (`DS` par défaut), `chapitre`, `note` facultatifs.
- `liensQuiz` / `liensFiches` : liens manuels, désignés par titre (+ matière) ; ceux qui ne correspondent à rien sont ignorés. Les liens automatiques (même matière + chapitre) n'ont pas besoin d'être écrits.
- Même titre, même date et même matière qu'un DS existant : il est mis à jour (les liens s'ajoutent).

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
    { "type": "tableau", "entetes": ["Équipement", "Couche"], "lignes": [["Hub", "1"], ["Routeur", "3"]] },
    { "type": "image", "src": "data:image/jpeg;base64,…", "legende": "Schéma du réseau" }
  ]
}
```

- `"type": "fiche"` est obligatoire.
- `exemple` et `attention` acceptent un `titre` facultatif.
- `image` : `src` = image intégrée (`data:image/…;base64,…`), `legende` facultative. À l'import, l'image est redimensionnée (1200 px maximum) et recompressée en JPEG. Les images sont stockées à part (IndexedDB), et incluses dans les sauvegardes et les partages.
- Seul `**gras**` est interprété (sauf dans `formule`) ; le HTML s'affiche tel quel.
- Même titre et même matière qu'une fiche existante : la fiche est **remplacée** (ses liens avec les DS sont gardés).

## Technique

- Une seule page HTML/CSS/JS, sans dépendance ni serveur. Le même code sert l'appli web et l'APK Android ([Capacitor](https://capacitorjs.com/)).
- Version web : `manifest.webmanifest` + service worker (`sw.js`) qui met toute l'appli en cache pour l'usage hors ligne.
- Données : `localStorage` du navigateur ou de l'appli ; images des fiches dans IndexedDB.
- Polices : Bricolage Grotesque et Atkinson Hyperlegible, sous licence SIL Open Font License 1.1.

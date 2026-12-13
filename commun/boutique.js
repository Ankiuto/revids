// RéviDS — catalogue de la boutique, commun à l'appli (version publique : achats sur l'appareil) et au serveur
// (version perso : pb_hooks/revisions/catalogue.js, copie envoyée par scripts/deployer-serveur.sh).
// Tout est original : CSS (app.css, cadres.css), particules en JS et sons synthétisés (Web Audio). Aucune image ni son sous licence.
//
// valeur selon la catégorie :
//   theme  { theme }          → data-rev sur <html> (app.css)
//   accent { couleurs: [principale, secondaire] } → boutons et barres
//   fond   { classe }         → motif derrière l'appli (data-fond)
//   cadre  { classe }         → autour de l'avatar (cadres.css, aussi dans le menu du tableau de bord)
//   titre  { texte, classe? } → sous le pseudo (appli et tableau de bord)
//   effet  { effet }          → animation à chaque bonne réponse
//   son    { son }            → son à chaque bonne réponse
// niveau = niveau requis ; succes = succès requis (version perso ; dans la version publique : niveau 8).
(function (racine, fabrique) {
  var m = fabrique();
  if (typeof module === "object" && module.exports) module.exports = m;
  else racine.RevBoutique = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var ITEMS = [
    // ----- Thèmes -----
    { code: "theme_surligneur", categorie: "theme", rarete: "commun", prix: 80, nom: "Surligneur", description: "Le jaune fluo et le stylo rouge de la première RéviDS.", valeur: { theme: "surligneur" } },
    { code: "theme_sable", categorie: "theme", rarete: "commun", prix: 80, nom: "Sable chaud", description: "Beige doux et terre cuite.", valeur: { theme: "sable" } },
    { code: "theme_menthe", categorie: "theme", rarete: "commun", prix: 90, nom: "Menthe à l'eau", description: "Vert d'eau frais et reposant.", valeur: { theme: "menthe" } },
    { code: "theme_ocean", categorie: "theme", rarete: "commun", prix: 90, nom: "Océan", description: "Bleus profonds et écume.", valeur: { theme: "ocean" } },
    { code: "theme_foret", categorie: "theme", rarete: "commun", prix: 90, nom: "Forêt", description: "Mousse, pin et sous-bois.", valeur: { theme: "foret" } },
    { code: "theme_corail", categorie: "theme", rarete: "commun", prix: 90, nom: "Corail", description: "Pêche, corail et lagon.", valeur: { theme: "corail" } },
    { code: "theme_papier", categorie: "theme", rarete: "rare", prix: 120, nom: "Cahier à carreaux", description: "Papier quadrillé, encre bleue, marge rouge.", valeur: { theme: "papier" } },
    { code: "theme_lavande", categorie: "theme", rarete: "rare", prix: 120, nom: "Lavande", description: "Mauve tendre et violet.", valeur: { theme: "lavande" } },
    { code: "theme_cafe", categorie: "theme", rarete: "rare", prix: 120, nom: "Café crème", description: "Expresso, lait et caramel, en sombre.", valeur: { theme: "cafe" } },
    { code: "theme_sakura", categorie: "theme", rarete: "rare", prix: 130, nom: "Cerisier", description: "Rose pâle et bois sombre.", valeur: { theme: "sakura" } },
    { code: "theme_automne", categorie: "theme", rarete: "rare", prix: 130, nom: "Automne", description: "Feuilles rousses et ciel gris.", valeur: { theme: "automne" } },
    { code: "theme_glace", categorie: "theme", rarete: "rare", prix: 140, nom: "Glacier", description: "Bleu de glace, blanc neige.", valeur: { theme: "glace" } },
    { code: "theme_craie", categorie: "theme", rarete: "rare", prix: 150, nom: "Tableau noir", description: "Vert ardoise et craie blanche.", valeur: { theme: "craie" } },
    { code: "theme_parchemin", categorie: "theme", rarete: "rare", prix: 150, nom: "Parchemin", description: "Papier ancien et encre sépia.", valeur: { theme: "parchemin" } },
    { code: "theme_nuit", categorie: "theme", rarete: "epique", prix: 200, nom: "Nuit d'encre", description: "Bleu nuit profond, reflets cyan.", valeur: { theme: "nuit" }, niveau: 3 },
    { code: "theme_terminal", categorie: "theme", rarete: "epique", prix: 220, nom: "Terminal", description: "Vert phosphore sur écran noir, lignes de balayage.", valeur: { theme: "terminal" }, niveau: 4 },
    { code: "theme_neon", categorie: "theme", rarete: "epique", prix: 240, nom: "Néon", description: "Noir mat et lueurs électriques.", valeur: { theme: "neon" }, niveau: 5 },
    { code: "theme_manga", categorie: "theme", rarete: "epique", prix: 240, nom: "Planche de manga", description: "Noir et blanc, trame de points, contours épais.", valeur: { theme: "manga" }, niveau: 5 },
    { code: "theme_synthwave", categorie: "theme", rarete: "legendaire", prix: 300, nom: "Synthwave", description: "Coucher de soleil violet et grille rose.", valeur: { theme: "synthwave" }, niveau: 7 },
    { code: "theme_jojo", categorie: "theme", rarete: "legendaire", prix: 320, nom: "Verre rose", description: "Le verre dépoli rose et violet du tableau de bord.", valeur: { theme: "jojo" }, niveau: 6 },

    // ----- Couleurs (boutons, barres, sélection) -----
    { code: "accent_menthe", categorie: "accent", rarete: "commun", prix: 50, nom: "Menthe", valeur: { couleurs: ["#2fd39a", "#2a7fff"] } },
    { code: "accent_cerise", categorie: "accent", rarete: "commun", prix: 50, nom: "Cerise", valeur: { couleurs: ["#e5304f", "#ff9a3d"] } },
    { code: "accent_citron", categorie: "accent", rarete: "commun", prix: 50, nom: "Citron", valeur: { couleurs: ["#e8c300", "#7cc242"] } },
    { code: "accent_lagon", categorie: "accent", rarete: "commun", prix: 60, nom: "Lagon", valeur: { couleurs: ["#14b8c4", "#3fa8ff"] } },
    { code: "accent_azur", categorie: "accent", rarete: "rare", prix: 110, nom: "Azur", valeur: { couleurs: ["#3fa8ff", "#7a4dff"] } },
    { code: "accent_or", categorie: "accent", rarete: "rare", prix: 120, nom: "Or", valeur: { couleurs: ["#ffb81f", "#e5485d"] } },
    { code: "accent_prune", categorie: "accent", rarete: "rare", prix: 110, nom: "Prune", valeur: { couleurs: ["#8e3fb8", "#e05ca8"] } },
    { code: "accent_emeraude", categorie: "accent", rarete: "rare", prix: 120, nom: "Émeraude", valeur: { couleurs: ["#0f9d6b", "#16c2a0"] } },
    { code: "accent_ardoise", categorie: "accent", rarete: "rare", prix: 90, nom: "Ardoise", valeur: { couleurs: ["#4b5d73", "#8ea3bd"] } },
    { code: "accent_aurore", categorie: "accent", rarete: "epique", prix: 220, nom: "Aurore", valeur: { couleurs: ["#ff6a8e", "#ffa53f"] }, niveau: 4 },
    { code: "accent_rubis", categorie: "accent", rarete: "epique", prix: 220, nom: "Rubis", valeur: { couleurs: ["#c3123b", "#ff4f7b"] }, niveau: 4 },
    { code: "accent_abysse", categorie: "accent", rarete: "legendaire", prix: 380, nom: "Abysse", valeur: { couleurs: ["#18e0d0", "#ff3ec8"] }, niveau: 12 },

    // ----- Fonds (motif discret derrière l'appli) -----
    { code: "fond_pois", categorie: "fond", rarete: "commun", prix: 50, nom: "Petits pois", description: "Des pois réguliers, tout doux.", valeur: { classe: "fond-pois" } },
    { code: "fond_trame", categorie: "fond", rarete: "commun", prix: 60, nom: "Trame de points", description: "Les points de trame des vieilles bandes dessinées.", valeur: { classe: "fond-trame" } },
    { code: "fond_carreaux", categorie: "fond", rarete: "commun", prix: 60, nom: "Carreaux", description: "Un quadrillage léger.", valeur: { classe: "fond-carreaux" } },
    { code: "fond_diagonales", categorie: "fond", rarete: "commun", prix: 60, nom: "Diagonales", description: "Fines rayures en biais.", valeur: { classe: "fond-diagonales" } },
    { code: "fond_vagues", categorie: "fond", rarete: "rare", prix: 120, nom: "Vagues", description: "Des ondulations qui bougent à peine.", valeur: { classe: "fond-vagues" } },
    { code: "fond_hexagones", categorie: "fond", rarete: "rare", prix: 130, nom: "Nid d'abeille", description: "Un pavage d'hexagones.", valeur: { classe: "fond-hexagones" } },
    { code: "fond_vitesse", categorie: "fond", rarete: "rare", prix: 150, nom: "Lignes de vitesse", description: "Ça va vite, très vite.", valeur: { classe: "fond-vitesse" } },
    { code: "fond_bulles", categorie: "fond", rarete: "rare", prix: 150, nom: "Bulles", description: "Des bulles qui remontent lentement.", valeur: { classe: "fond-bulles" } },
    { code: "fond_etoiles", categorie: "fond", rarete: "epique", prix: 260, nom: "Ciel étoilé", description: "Des étoiles qui scintillent pendant que tu révises.", valeur: { classe: "fond-etoiles" }, niveau: 6 },
    { code: "fond_aurore", categorie: "fond", rarete: "epique", prix: 280, nom: "Aurore boréale", description: "Des voiles de couleur qui ondulent.", valeur: { classe: "fond-aurore" }, niveau: 6 },
    { code: "fond_grille", categorie: "fond", rarete: "epique", prix: 280, nom: "Grille rétro", description: "Une grille lumineuse qui file vers l'horizon.", valeur: { classe: "fond-grille" }, niveau: 7 },
    { code: "fond_gogogo", categorie: "fond", rarete: "legendaire", prix: 500, nom: "ゴゴゴ", description: "Des ゴ géants flottent en arrière-plan.", valeur: { classe: "fond-gogogo" }, niveau: 12 },

    // ----- Cadres d'avatar (appli et menu du tableau de bord) -----
    { code: "cadre_simple", categorie: "cadre", rarete: "commun", prix: 30, nom: "Anneau simple", description: "Un fin cercle à ta couleur.", valeur: { classe: "cadre-simple" } },
    { code: "cadre_pointilles", categorie: "cadre", rarete: "commun", prix: 40, nom: "Pointillés", description: "Un cercle en pointillés.", valeur: { classe: "cadre-pointilles" } },
    { code: "cadre_neon", categorie: "cadre", rarete: "commun", prix: 40, nom: "Anneau néon", description: "Un halo rose qui grésille doucement.", valeur: { classe: "cadre-neon" } },
    { code: "cadre_double", categorie: "cadre", rarete: "commun", prix: 50, nom: "Double anneau", description: "Deux cercles concentriques.", valeur: { classe: "cadre-double" } },
    { code: "cadre_givre", categorie: "cadre", rarete: "rare", prix: 100, nom: "Givre", description: "Un halo de glace bleutée.", valeur: { classe: "cadre-givre" } },
    { code: "cadre_pixel", categorie: "cadre", rarete: "rare", prix: 110, nom: "Bordure pixel", description: "Un cadre en escalier façon vieille console.", valeur: { classe: "cadre-pixel" } },
    { code: "cadre_coeur", categorie: "cadre", rarete: "rare", prix: 110, nom: "Petit cœur", description: "Un cœur battant au coin de l'avatar.", valeur: { classe: "cadre-coeur" } },
    { code: "cadre_or", categorie: "cadre", rarete: "rare", prix: 130, nom: "Double anneau d'or", description: "Pour les élèves qui brillent.", valeur: { classe: "cadre-or" } },
    { code: "cadre_etoile", categorie: "cadre", rarete: "rare", prix: 140, nom: "Étoile filante", description: "Une étoile qui fait le tour.", valeur: { classe: "cadre-etoile" } },
    { code: "cadre_flamme", categorie: "cadre", rarete: "epique", prix: 240, nom: "Flamme", description: "Un anneau de feu qui vacille.", valeur: { classe: "cadre-flamme" }, niveau: 4 },
    { code: "cadre_orbite", categorie: "cadre", rarete: "epique", prix: 260, nom: "Orbite", description: "Deux satellites tournent autour de toi.", valeur: { classe: "cadre-orbite" }, niveau: 5 },
    { code: "cadre_glitch", categorie: "cadre", rarete: "epique", prix: 260, nom: "Glitch", description: "Un cadre qui bugge en rouge et cyan.", valeur: { classe: "cadre-glitch" }, niveau: 6 },
    { code: "cadre_arc", categorie: "cadre", rarete: "epique", prix: 280, nom: "Arc-en-ciel", description: "Un anneau de toutes les couleurs, qui tourne.", valeur: { classe: "cadre-arc" }, niveau: 7 },
    { code: "cadre_cristal", categorie: "cadre", rarete: "legendaire", prix: 420, nom: "Cristal", description: "Des facettes qui scintillent.", valeur: { classe: "cadre-cristal" }, niveau: 10 },
    { code: "cadre_aura", categorie: "cadre", rarete: "legendaire", prix: 450, nom: "Aura menaçante", description: "Un tourbillon rose et violet, avec son ゴ.", valeur: { classe: "cadre-aura" }, niveau: 15 },

    // ----- Titres (sous ton pseudo) -----
    { code: "titre_studieux", categorie: "titre", rarete: "commun", prix: 30, nom: "« Studieux·se »", valeur: { texte: "Studieux·se" } },
    { code: "titre_minuit", categorie: "titre", rarete: "commun", prix: 30, nom: "« Révise à minuit »", valeur: { texte: "Révise à minuit" } },
    { code: "titre_levetot", categorie: "titre", rarete: "commun", prix: 30, nom: "« Lève-tôt »", valeur: { texte: "Lève-tôt" } },
    { code: "titre_zen", categorie: "titre", rarete: "commun", prix: 30, nom: "« Zen avant le DS »", valeur: { texte: "Zen avant le DS" } },
    { code: "titre_rat", categorie: "titre", rarete: "commun", prix: 40, nom: "« Rat de bibliothèque »", valeur: { texte: "Rat de bibliothèque" } },
    { code: "titre_qcm", categorie: "titre", rarete: "commun", prix: 40, nom: "« As du QCM »", valeur: { texte: "As du QCM" } },
    { code: "titre_reseau", categorie: "titre", rarete: "commun", prix: 40, nom: "« Pro du réseau »", valeur: { texte: "Pro du réseau" } },
    { code: "titre_code", categorie: "titre", rarete: "commun", prix: 40, nom: "« Codeur·se fou·folle »", valeur: { texte: "Codeur·se fou·folle" } },
    { code: "titre_juriste", categorie: "titre", rarete: "commun", prix: 40, nom: "« Juriste en herbe »", valeur: { texte: "Juriste en herbe" } },
    { code: "titre_matheux", categorie: "titre", rarete: "commun", prix: 40, nom: "« Matheux·se »", valeur: { texte: "Matheux·se" } },
    { code: "titre_polyglotte", categorie: "titre", rarete: "commun", prix: 40, nom: "« Polyglotte »", valeur: { texte: "Polyglotte" } },
    { code: "titre_fiches", categorie: "titre", rarete: "rare", prix: 90, nom: "« Maître des fiches »", valeur: { texte: "Maître des fiches" } },
    { code: "titre_chrono", categorie: "titre", rarete: "rare", prix: 90, nom: "« Roi·Reine du chrono »", valeur: { texte: "Roi·Reine du chrono" } },
    { code: "titre_stratege", categorie: "titre", rarete: "rare", prix: 100, nom: "« Stratège »", valeur: { texte: "Stratège" } },
    { code: "titre_cerveau", categorie: "titre", rarete: "rare", prix: 110, nom: "« Cerveau en feu »", valeur: { texte: "Cerveau en feu", classe: "titre-feu" } },
    { code: "titre_encyclo", categorie: "titre", rarete: "rare", prix: 120, nom: "« Encyclopédie vivante »", valeur: { texte: "Encyclopédie vivante" }, niveau: 5 },
    { code: "titre_sansfaute", categorie: "titre", rarete: "epique", prix: 0, nom: "« Sans faute »", description: "Offert avec le succès « Parfait ».", valeur: { texte: "Sans faute" }, succes: "parfait" },
    { code: "titre_inarretable", categorie: "titre", rarete: "epique", prix: 200, nom: "« Inarrêtable »", description: "Débloqué par 7 jours de série.", valeur: { texte: "Inarrêtable" }, succes: "serie_7" },
    { code: "titre_boss", categorie: "titre", rarete: "epique", prix: 220, nom: "« Boss final »", valeur: { texte: "Boss final", classe: "titre-neon" }, niveau: 6 },
    { code: "titre_champion", categorie: "titre", rarete: "epique", prix: 240, nom: "« Champion·ne du BTS »", valeur: { texte: "Champion·ne du BTS", classe: "titre-or" }, niveau: 8 },
    { code: "titre_menace", categorie: "titre", rarete: "legendaire", prix: 400, nom: "« ゴゴゴ »", description: "Le titre qui fait trembler les copies.", valeur: { texte: "ゴゴゴ", classe: "titre-menace" }, niveau: 10 },
    { code: "titre_legende", categorie: "titre", rarete: "legendaire", prix: 480, nom: "« Légende vivante »", description: "En lettres arc-en-ciel.", valeur: { texte: "Légende vivante", classe: "titre-arc" }, niveau: 15 },

    // ----- Effets de bonne réponse -----
    { code: "effet_eclats", categorie: "effet", rarete: "commun", prix: 50, nom: "Éclats", description: "Une gerbe d'éclats à chaque bonne réponse.", valeur: { effet: "eclats" } },
    { code: "effet_onde", categorie: "effet", rarete: "commun", prix: 60, nom: "Onde de choc", description: "Un anneau qui s'élargit.", valeur: { effet: "onde" } },
    { code: "effet_bulles", categorie: "effet", rarete: "commun", prix: 60, nom: "Bulles", description: "Des bulles qui s'envolent.", valeur: { effet: "bulles" } },
    { code: "effet_coeurs", categorie: "effet", rarete: "rare", prix: 100, nom: "Cœurs", description: "Une pluie de petits cœurs.", valeur: { effet: "coeurs" } },
    { code: "effet_etoiles", categorie: "effet", rarete: "rare", prix: 110, nom: "Étoiles", description: "Des étoiles qui jaillissent.", valeur: { effet: "etoiles" } },
    { code: "effet_flocons", categorie: "effet", rarete: "rare", prix: 120, nom: "Flocons", description: "Une neige légère tombe.", valeur: { effet: "flocons" } },
    { code: "effet_pixels", categorie: "effet", rarete: "rare", prix: 120, nom: "Pixels", description: "Une explosion de pixels de jeu vidéo.", valeur: { effet: "pixels" } },
    { code: "effet_confettis", categorie: "effet", rarete: "rare", prix: 140, nom: "Confettis", valeur: { effet: "confettis" } },
    { code: "effet_pieces", categorie: "effet", rarete: "epique", prix: 220, nom: "Pluie de pièces", description: "Ça rapporte.", valeur: { effet: "pieces" }, niveau: 4 },
    { code: "effet_arc", categorie: "effet", rarete: "epique", prix: 240, nom: "Arc-en-ciel", description: "Un arc de couleurs qui se déploie.", valeur: { effet: "arc" }, niveau: 5 },
    { code: "effet_feux", categorie: "effet", rarete: "epique", prix: 260, nom: "Feu d'artifice", description: "Trois bouquets qui éclatent.", valeur: { effet: "feux" }, niveau: 6 },
    { code: "effet_gogogo", categorie: "effet", rarete: "epique", prix: 280, nom: "ゴゴゴ flottants", description: "Des lettres ゴ montent autour de la carte.", valeur: { effet: "gogogo" }, niveau: 8 },
    { code: "effet_eclair", categorie: "effet", rarete: "legendaire", prix: 400, nom: "Coup de foudre", description: "Un éclair zèbre l'écran.", valeur: { effet: "eclair" }, niveau: 10 },
    { code: "effet_impact", categorie: "effet", rarete: "legendaire", prix: 450, nom: "Impact ドン", description: "Un gros ドン et des rayons.", valeur: { effet: "impact" }, succes: "serie_30" },

    // ----- Sons de bonne réponse (synthétisés) -----
    { code: "son_pop", categorie: "son", rarete: "commun", prix: 30, nom: "Pop", valeur: { son: "pop" } },
    { code: "son_bulle", categorie: "son", rarete: "commun", prix: 40, nom: "Bulle", valeur: { son: "bulle" } },
    { code: "son_clic", categorie: "son", rarete: "commun", prix: 40, nom: "Déclic", valeur: { son: "clic" } },
    { code: "son_xylo", categorie: "son", rarete: "rare", prix: 80, nom: "Xylophone", valeur: { son: "xylo" } },
    { code: "son_arcade", categorie: "son", rarete: "rare", prix: 90, nom: "Arcade", valeur: { son: "arcade" } },
    { code: "son_piano", categorie: "son", rarete: "rare", prix: 100, nom: "Piano", valeur: { son: "piano" } },
    { code: "son_laser", categorie: "son", rarete: "rare", prix: 100, nom: "Laser", valeur: { son: "laser" } },
    { code: "son_carillon", categorie: "son", rarete: "epique", prix: 200, nom: "Carillon", valeur: { son: "carillon" }, niveau: 7 },
    { code: "son_harpe", categorie: "son", rarete: "epique", prix: 220, nom: "Harpe", valeur: { son: "harpe" }, niveau: 5 },
    { code: "son_victoire", categorie: "son", rarete: "legendaire", prix: 350, nom: "Fanfare", description: "Une petite fanfare de victoire.", valeur: { son: "victoire" }, niveau: 9 },

    // ----- Divers -----
    { code: "protection_serie", categorie: "protection", rarete: "rare", prix: 60, nom: "Protection de série",
      description: "Sauve ta série si tu oublies de réviser un jour (2 en stock maximum).", valeur: {} },
  ];
  var CATEGORIES = [["theme", "Thèmes"], ["accent", "Couleurs"], ["fond", "Fonds"], ["cadre", "Cadres"], ["titre", "Titres"], ["effet", "Effets"], ["son", "Sons"], ["protection", "Divers"]];
  return { ITEMS: ITEMS, CATEGORIES: CATEGORIES };
});

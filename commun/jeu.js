// RéviDS — règles du jeu communes à l'appli (navigateur, APK) et au serveur (PocketBase, pb_hooks).
// UN SEUL ENDROIT pour : la comparaison des réponses, la correction de chaque format, les boîtes de Leitner,
// le format d'affichage d'une question selon le mode. Le serveur recorrige avec ce même code.
//
// Contraintes : JavaScript simple (le moteur de PocketBase n'accepte pas tout l'ES récent : pas de « ?. », « ?? »,
// ni de décomposition d'objets), aucune dépendance, aucune date « locale » (le jour courant est passé en paramètre).
// Copie côté serveur : pocketbase/pb_hooks/revisions/commun.js (scripts/deployer-serveur.sh), ne pas la modifier à la main.
(function (racine, fabrique) {
  var m = fabrique();
  if (typeof module === "object" && module.exports) module.exports = m;
  else racine.RevJeu = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------- Comparaison des réponses tapées ----------
  // Casse, accents, guillemets, espaces en trop et ponctuation en début / fin ignorés ;
  // en second essai, toute ponctuation est ignorée (« 2^(32-n) » = « 2^(32 - n) », « l'entreprise » = « l entreprise »).
  function normaliser(t) {
    return String(t == null ? "" : t)
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[’‘`´]/g, "'").replace(/[«»“”]/g, '"')
      .replace(/\s+/g, " ")
      .replace(/^[\s"'.,;:!?()]+|[\s"'.,;:!?()]+$/g, "")
  }
  function sansPonctuation(t) { return normaliser(t).replace(/[^a-z0-9]+/g, "") }
  function egal(a, b) {
    var na = normaliser(a), nb = normaliser(b)
    if (!na || !nb) return false
    return na === nb || (sansPonctuation(a) !== "" && sansPonctuation(a) === sansPonctuation(b))
  }
  // Réponses acceptées : « a|b » (RéviDS), « a / b » ou « a ou b » (Révisions)
  function variantes(attendu) {
    var s = String(attendu == null ? "" : attendu)
    var out = [s].concat(s.split("|")).concat(s.split(/\s+\/\s+|\s+ou\s+/i))
    return out.map(function (x) { return x.trim() }).filter(function (x, i, t) { return x && t.indexOf(x) === i })
  }

  // ---------- Vrai / faux ----------
  function enBooleen(v) {
    if (v === true || v === false) return v
    var n = normaliser(v)
    if (/^(v|vrai|true|oui|1)$/.test(n)) return true
    if (/^(f|faux|false|non|0)$/.test(n)) return false
    return null
  }

  // ---------- Formats d'affichage ----------
  // Question au format commun : { type, question, reponse, distracteurs: [], donnees: {}, explication }
  //   types Révisions : definition, trou, liste, ordre, association, commande, manuelle, traduction
  //   types RéviDS    : qcm (reponse = bonne réponse, distracteurs = les autres choix, donnees.choix = ordre d'origine),
  //                     vf (reponse = "vrai" | "faux"), courte (reponse avec variantes « | »), carte
  var COURTE = 60      // une réponse plus longue ne se tape pas : elle passe en flashcard
  var MODES_VARIES = ["survie", "express", "defi", "boss", "duel", "mixte", "classique", "examen", "erreurs"]

  function formats(q, mode) {
    var type = q.type, d = q.donnees || {}, rep = String(q.reponse || "")
    var qcmOk = (q.distracteurs || []).length >= 2
    // Types RéviDS : un seul format, quel que soit le mode (sauf vrai/faux éclair et association)
    if (mode === "association") return type === "association" || (type === "definition" && d.terme) || ((type === "courte" || type === "carte") && rep.length <= 110 && String(q.question || "").length <= 90) ? ["paire"] : []
    if (type === "qcm") return mode === "flashcards" ? ["flashcard"] : mode === "eclair" ? ["vf_def"] : mode === "association" || mode === "trous" ? [] : ["qcm"]
    if (type === "vf") return mode === "association" || mode === "trous" ? [] : mode === "flashcards" ? ["flashcard"] : ["vf"]
    if (type === "courte") return mode === "eclair" || mode === "association" ? [] : mode === "flashcards" ? ["flashcard"] : mode === "qcm" ? [] : ["saisie"]
    if (type === "carte") return mode === "flashcards" || MODES_VARIES.indexOf(mode) >= 0 ? (mode === "examen" ? [] : ["flashcard"]) : []
    // Vocabulaire de langue : flashcards seulement
    if (type === "traduction") return mode === "qcm" || mode === "trous" || mode === "eclair" ? [] : ["flashcard"]
    // Vrai/faux éclair : « terme : définition proposée » ou « question → réponse proposée », vraie ou prise parmi les distracteurs
    if (mode === "eclair") return qcmOk && ((type === "definition" && d.terme) || type === "trou" || type === "commande" || (type === "manuelle" && d.qcm)) ? ["vf_def"] : []
    switch (mode) {
      case "qcm":
        if (type === "manuelle") return d.qcm ? ["qcm"] : []
        return ["definition", "trou", "commande"].indexOf(type) >= 0 && qcmOk ? ["qcm"] : []
      case "flashcards":
        return type === "association" ? [] : ["flashcard"]
      case "trous":
        if (type === "definition") return d.terme ? ["saisie_inverse"] : []
        if (type === "trou" || type === "commande") return ["saisie"]
        if (type === "manuelle") return d.qcm || rep.length <= COURTE ? ["saisie"] : []
        if (type === "liste") return ["liste"]
        return []
      default: {   // survie, express, défi, boss, duel, mixte… : on varie
        if (type === "definition") return (qcmOk ? ["qcm"] : []).concat(d.terme ? ["saisie_inverse"] : ["flashcard"])
        if (type === "trou") return (qcmOk ? ["qcm"] : []).concat(["saisie"])
        if (type === "commande") return ["saisie"]
        if (type === "manuelle") return d.qcm ? ["qcm"] : rep.length <= COURTE ? ["saisie"] : ["flashcard"]
        if (type === "liste") return ["liste"]
        if (type === "ordre") return ["ordre"]
        return []
      }
    }
  }

  // Bonne réponse à afficher / à comparer pour un format
  function attendu(q, format) {
    if (format === "saisie_inverse") return (q.donnees || {}).terme || ""
    if (q.type === "vf" || format === "vf") return enBooleen(q.reponse) ? "Vrai" : "Faux"
    if (q.type === "courte") return String(q.reponse || "").split("|")[0].trim()
    if (format === "ordre" || format === "liste") return ((q.donnees || {}).elements || []).join("\n")
    return String(q.reponse || "")
  }

  // ---------- Correction ----------
  // reponse selon le format : texte (qcm, saisie), true/false ou "vrai"/"faux" (vf), tableau (ordre),
  // texte ou tableau (liste), "rate" | "dur" | "facile" ou true / false (flashcard : auto-évaluée).
  // vf_def (vrai/faux éclair) : la question servie porte « proposee » (la définition affichée) ; vrai si c'est la bonne.
  // force = « J'avais bon » sur une réponse tapée (RéviDS) : comptée juste, mais auto-évaluée (moins d'XP).
  function corriger(q, format, reponse, extra) {
    extra = extra || {}
    var d = q.donnees || {}
    switch (format) {
      case "qcm": return { ok: egal(reponse, q.reponse) }
      case "vf": { var b = enBooleen(reponse); return { ok: b !== null && b === enBooleen(q.reponse) } }
      case "vf_def": {
        var juste = egal(extra.proposee, q.reponse), dit = enBooleen(reponse)
        return { ok: dit !== null && dit === juste }
      }
      case "saisie": case "saisie_inverse": {
        if (extra.force) return { ok: true, force: true }
        var bon = format === "saisie_inverse" ? (d.terme || "") : q.reponse
        return { ok: variantes(bon).some(function (v) { return egal(reponse, v) }) }
      }
      case "liste": {
        var tapes = (Array.isArray(reponse) ? reponse : String(reponse || "").split(/[\n,;]+/)).map(normaliser).filter(Boolean)
        var elements = d.elements || []
        var trouves = elements.filter(function (e) {
          var n = normaliser(e)
          return tapes.some(function (t) { return t === n || (t.length >= 4 && (n.indexOf(t) >= 0 || t.indexOf(n) >= 0)) })
        })
        return { ok: elements.length > 0 && trouves.length >= Math.ceil(elements.length * 0.75), trouves: trouves,
          manquants: elements.filter(function (e) { return trouves.indexOf(e) < 0 }) }
      }
      case "ordre": {
        var t = Array.isArray(reponse) ? reponse : [], e = d.elements || []
        return { ok: t.length === e.length && e.length > 0 && t.every(function (x, i) { return egal(x, e[i]) }) }
      }
      case "paire": {     // association : reponse = { gauche, droite } (terme ↔ définition, ou une ligne d'un tableau)
        var g = reponse && reponse.gauche, dr = reponse && reponse.droite
        if (q.type === "definition") return { ok: egal(g, d.terme) && egal(dr, String(q.reponse || "").replace(/\.$/, "")) }
        if (q.type === "courte" || q.type === "carte") return { ok: egal(g, q.question) && variantes(q.reponse).some(function (v) { return egal(dr, v.replace(/\.$/, "")) }) }
        return { ok: (d.paires || []).some(function (p) { return egal(g, p[0]) && egal(dr, p[1]) }) }
      }
      case "flashcard": {
        var note = reponse === true ? "dur" : reponse === false ? "rate" : ["rate", "dur", "facile"].indexOf(reponse) >= 0 ? reponse : "rate"
        return { ok: note !== "rate", note: note, auto: true }
      }
    }
    return { ok: false }
  }

  // ---------- Répétition espacée : boîtes de Leitner (RéviDS) ----------
  // Bonne réponse → boîte suivante (5 au plus) ; mauvaise → boîte 1, à revoir demain.
  // Boîtes 1 à 5 : J+1, J+3, J+7, J+14, J+30. Boîte 0 = jamais vue (à revoir tout de suite).
  var INTERVALLES = [0, 1, 3, 7, 14, 30]
  function ajouterJours(jour, n) { return new Date(Date.parse(jour + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10) }
  function ecartJours(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000) }
  // etat : { boite, vu, ok } (valeurs absentes = 0) ; renvoie le nouvel état complet
  function leitner(etat, ok, aujourdhui) {
    etat = etat || {}
    var boite = ok ? Math.min(5, (etat.boite || 0) + 1) : 1
    return { boite: boite, prochaine: ajouterJours(aujourdhui, ok ? INTERVALLES[boite] : 1), dernier: !!ok,
      vu: (etat.vu || 0) + 1, ok: (etat.ok || 0) + (ok ? 1 : 0) }
  }
  function aRevoir(etat, aujourdhui) { return !etat || !etat.prochaine || etat.prochaine <= aujourdhui }

  // ---------- Note sur 20 ----------
  function note20(bonnes, total) { return total ? Math.round(bonnes / total * 40) / 2 : 0 }

  // ---------- Identifiants compatibles PocketBase (15 caractères a-z 0-9), créés hors ligne ----------
  function nouvelId() {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", s = ""
    var c = typeof crypto !== "undefined" && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(15)) : null
    for (var i = 0; i < 15; i++) s += a[(c ? c[i] : Math.floor(Math.random() * 256)) % 36]
    return s
  }
  function idValide(id) { return /^[a-z0-9]{15}$/.test(String(id || "")) }

  return { normaliser: normaliser, egal: egal, variantes: variantes, enBooleen: enBooleen, formats: formats, attendu: attendu,
    corriger: corriger, INTERVALLES: INTERVALLES, leitner: leitner, aRevoir: aRevoir, ajouterJours: ajouterJours, ecartJours: ecartJours,
    note20: note20, nouvelId: nouvelId, idValide: idValide, COURTE: COURTE }
})

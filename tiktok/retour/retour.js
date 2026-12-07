// Relais du retour de TikTok (API for Business, Accounts API).
//
// TikTok exige une adresse de retour en https, sans port : l'outil, qui tourne
// sur http://localhost:3500, ne peut pas la recevoir lui-même. Cette page reçoit
// donc `auth_code` et `state`, et les renvoie à l'outil, par une navigation du
// navigateur. Elle ne contient AUCUN secret et n'appelle aucun serveur :
// l'échange du code contre un jeton se fait dans l'API de l'outil.
//
// Règles :
// - la destination est écrite ici, en dur : jamais lue dans l'adresse (pas de
//   redirection ouverte) ;
// - seuls `auth_code` et `state` passent, bornés en taille et en caractères ;
// - l'adresse est nettoyée avant de partir, pour que le code ne reste ni dans
//   l'historique ni dans un en-tête Referer.
(function () {
  "use strict";

  var OUTIL = "http://localhost:3500";
  var RETOUR = OUTIL + "/comptes/tiktok/retour-entreprise";
  var COMPTES = OUTIL + "/comptes";
  var TAILLE_MAX = 2048;
  // Les caractères « non réservés » d'une adresse, plus ceux que TikTok met
  // dans ses codes. Tout le reste est refusé.
  var PERMIS = /^[A-Za-z0-9\-._~*!|=+/:,@]+$/;

  function montrer(id) {
    var etats = ["etat-attente", "etat-reussi", "etat-refuse", "etat-vide"];
    for (var i = 0; i < etats.length; i++) {
      var bloc = document.getElementById(etats[i]);
      if (bloc) bloc.hidden = etats[i] !== id;
    }
  }

  function valeurSure(valeur) {
    if (typeof valeur !== "string" || valeur.length === 0) return null;
    if (valeur.length > TAILLE_MAX || !PERMIS.test(valeur)) return null;
    return valeur;
  }

  var parametres = new URLSearchParams(window.location.search);
  // `auth_code` est le nom documenté ; `code` est accepté par prudence.
  var code = valeurSure(parametres.get("auth_code") || parametres.get("code"));
  var etat = valeurSure(parametres.get("state"));
  var refus = parametres.has("error") || parametres.has("error_code");
  var avaitDesParametres = window.location.search.length > 1;

  // L'adresse perd ses paramètres tout de suite, quoi qu'il arrive ensuite.
  try {
    window.history.replaceState(null, "", window.location.pathname);
  } catch (erreur) {
    // Sans conséquence : la navigation qui suit remplace la page.
  }

  var lienComptes = document.getElementById("lien-comptes");
  if (lienComptes) lienComptes.setAttribute("href", COMPTES);

  if (code && !refus) {
    var destination = new URL(RETOUR);
    destination.searchParams.set("auth_code", code);
    if (etat) destination.searchParams.set("state", etat);
    var lien = document.getElementById("lien-outil");
    if (lien) lien.setAttribute("href", destination.toString());
    montrer("etat-reussi");
    window.location.replace(destination.toString());
    return;
  }

  montrer(avaitDesParametres ? "etat-refuse" : "etat-vide");
})();

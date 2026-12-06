// =====================================================
// ÉTAPE 1 : LES DONNÉES ET LE CALCUL DU SOLDE
// =====================================================

// Nom sous lequel on range nos données dans la mémoire du téléphone
const CLE_STOCKAGE = "suivi-heures";

// Données vides : un profil (le répétiteur) et une liste de cours
function baseVide() {
  return {
    version: 2,
    profil: { nom: "", devise: "", numeroMomo: "", nomMomo: "" },
    cours: []   // chaque cours : { id, eleve, matiere, tarifHoraire, dateDebut, dateFin, seances, paiements }
  };
}

// Crée un cours vide
function nouveauCours(eleve, matiere, tarif, dateDebut) {
  return {
    id: Date.now(), eleve: eleve, matiere: matiere, tarifHoraire: tarif,
    dateDebut: dateDebut, dateFin: "", seances: [], paiements: [], creneaux: [], annulations: []
  };
}

// Lit les données dans la mémoire du téléphone
function charger() {
  const texte = localStorage.getItem(CLE_STOCKAGE);
  if (texte === null) {
    return baseVide();   // première utilisation
  }
  try {
    const lue = JSON.parse(texte);
    // Données déjà au nouveau format, ou anciennes données à convertir
    return lue.version === 2 ? lue : migrerV1(lue);
  } catch (erreur) {
    console.error("Données illisibles, on repart de zéro :", erreur);
    return baseVide();
  }
}

// Convertit l'ancien format (un seul cours, sans nom) vers le nouveau
function migrerV1(ancien) {
  const base = baseVide();
  const r = ancien.reglages || {};
  base.profil = {
    nom: r.nom || "", devise: r.devise || "", numeroMomo: r.numeroMomo || "", nomMomo: r.nomMomo || ""
  };
  const seances = ancien.seances || [];
  const paiements = ancien.paiements || [];
  if (seances.length > 0 || paiements.length > 0) {
    const c = nouveauCours("", "", r.tarifHoraire || 0, "");
    c.seances = seances;
    c.paiements = paiements;
    base.cours.push(c);
  }
  return base;
}

// Enregistre tout dans la mémoire du téléphone
function sauvegarder() {
  // On transforme l'objet en texte, car le stockage ne garde que du texte
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify(base));
}

// Les données de l'appli, chargées une fois au démarrage
let base = charger();
let coursActif = null;   // numéro du cours ouvert (null = on est sur l'accueil)
let donnees = null;      // vue simplifiée du cours ouvert (voir actualiserDonnees)

// Le cours actuellement ouvert
function cours() {
  return base.cours.find(function (c) { return c.id === coursActif; });
}

// Prépare "donnees" pour le cours ouvert : réglages (profil + tarif du cours),
// séances et paiements. Les listes sont les mêmes que dans le cours.
function actualiserDonnees() {
  const c = cours();
  donnees = {
    reglages: {
      nom: base.profil.nom, devise: base.profil.devise,
      numeroMomo: base.profil.numeroMomo, nomMomo: base.profil.nomMomo,
      tarifHoraire: c.tarifHoraire
    },
    seances: c.seances,
    paiements: c.paiements
  };
}


// ---------- Ajouter des événements ----------

// Ajoute une séance. Renvoie true si c'est accepté, false sinon.
function ajouterSeance(date, heures, rattrapage) {
  // Contrôles : une date est obligatoire, et un nombre d'heures positif
  if (!date || !(heures > 0)) {
    return false;
  }
  // Heures de rattrapage comprises dans cette séance (facultatif, jamais plus que les heures saisies)
  const dontRattrapage = Number(rattrapage) || 0;
  if (dontRattrapage < 0 || dontRattrapage > heures) {
    return false;
  }

  donnees.seances.push({
    id: Date.now(),                // numéro unique, utile pour corriger plus tard
    date: date,                    // format "2026-11-23"
    heures: Number(heures),        // on s'assure que c'est bien un nombre
    rattrapage: dontRattrapage,    // dont heures de rattrapage (0 si aucune)
    tarif: donnees.reglages.tarifHoraire   // tarif figé : un changement futur ne touche pas cette séance
  });

  sauvegarder();
  afficherResume();
  return true;
}

// Ajoute un paiement. Renvoie true si c'est accepté, false sinon.
function ajouterPaiement(date, montant) {
  if (!date || !(montant > 0)) {
    return false;
  }

  donnees.paiements.push({
    id: Date.now(),
    date: date,
    montant: Number(montant)
  });

  sauvegarder();
  afficherResume();
  return true;
}


// ---------- Le calcul ----------

// Tarif d'une séance : celui enregistré avec elle.
// Les séances saisies avant l'étape 4 n'en ont pas : on prend le tarif actuel.
function tarifDe(seance) {
  if (seance.tarif !== undefined) {
    return seance.tarif;
  }
  return donnees.reglages.tarifHoraire;
}

// Recalcule tout à partir du journal. On ne stocke jamais le solde :
// il se recalcule à chaque fois, donc une correction ne fausse rien.
function calculerSolde() {
  // Somme de toutes les heures de toutes les séances
  const totalHeures = donnees.seances.reduce((somme, s) => somme + s.heures, 0);

  // Somme de tous les paiements
  const totalPaye = donnees.paiements.reduce((somme, p) => somme + p.montant, 0);

  // Ce que les heures valent en argent : heures x tarif, séance par séance
  const montantDu = donnees.seances.reduce(function (somme, s) {
    return somme + s.heures * tarifDe(s);
  }, 0);

  // Vrai si au moins une séance a été payée à un autre tarif que le tarif actuel
  const tarifsMelanges = donnees.seances.some(function (s) {
    return tarifDe(s) !== donnees.reglages.tarifHoraire;
  });

  // Ce qu'il reste à payer
  const solde = montantDu - totalPaye;

  return {
    totalHeures: totalHeures,
    montantDu: montantDu,
    totalPaye: totalPaye,
    solde: solde,
    // Le solde exprimé en heures, au tarif actuel
    heuresImpayees: solde / donnees.reglages.tarifHoraire,
    tarifsMelanges: tarifsMelanges
  };
}


// ---------- Affichage (étape 2) ----------

// Met un nombre en forme lisible : 12000 devient "12 000"
function formaterNombre(n) {
  return n.toLocaleString("fr-FR");
}

// Arrondit à 2 décimales : 1.33333 devient 1.33
function arrondir(n) {
  return Math.round(n * 100) / 100;
}

// Transforme "2026-11-23" en "23/11/2026"
function formaterDate(dateISO) {
  const morceaux = dateISO.split("-");   // ["2026", "11", "23"]
  return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
}

// Écrit un texte dans l'élément de la page qui porte cet identifiant
function ecrire(id, texte) {
  document.getElementById(id).textContent = texte;
}

// Remplit une liste de la page à partir d'un tableau.
// fabriquerTexte est une petite fonction qui dit quoi écrire pour chaque ligne.
// quandSupprimer est la fonction appelée quand on clique sur la croix d'une ligne.
function remplirListe(idListe, elements, fabriquerTexte, quandSupprimer, messageVide) {
  const liste = document.getElementById(idListe);
  liste.replaceChildren();               // on vide la liste avant de la refaire

  // Cas où il n'y a encore rien à montrer
  if (elements.length === 0) {
    const vide = document.createElement("li");
    vide.className = "vide";
    vide.textContent = messageVide || "Rien d'enregistré pour l'instant";
    liste.appendChild(vide);
    return;
  }

  // On trie du plus récent au plus ancien.
  // [...elements] fait une copie, pour ne pas changer l'ordre des vraies données.
  const tries = [...elements].sort(function (a, b) {
    return b.date.localeCompare(a.date) || b.id - a.id;
  });

  // Une ligne <li> par élément
  for (const element of tries) {
    const ligne = document.createElement("li");

    // Le texte de la ligne
    const texte = document.createElement("span");
    texte.textContent = fabriquerTexte(element);
    ligne.appendChild(texte);

    // Le bouton pour supprimer la ligne en cas d'erreur de saisie
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "supprimer";
    bouton.textContent = "✕";
    bouton.setAttribute("aria-label", "Supprimer cette ligne");
    bouton.addEventListener("click", function () {
      quandSupprimer(element.id);   // on donne le numéro de la ligne à supprimer
    });
    ligne.appendChild(bouton);

    liste.appendChild(ligne);
  }
}

// Met à jour toute la page
function afficherResume() {
  const r = calculerSolde();
  const devise = donnees.reglages.devise;

  // Gros bloc du haut : si le solde est négatif, le parent a payé en avance
  if (r.solde < 0) {
    ecrire("solde-libelle", "Avance versée");
  } else {
    ecrire("solde-libelle", "Reste à payer");
  }
  ecrire("solde", formaterNombre(Math.abs(r.solde)) + " " + devise);
  const heures = formaterNombre(arrondir(Math.abs(r.heuresImpayees)));
  if (r.tarifsMelanges) {
    ecrire("solde-heures", "soit environ " + heures + " h au tarif actuel");
  } else {
    ecrire("solde-heures", "soit " + heures + " h");
  }

  ecrire("titre-cours", nomDuCours(cours()));

  // Nom du répétiteur sous le titre (vide si non renseigné)
  if (donnees.reglages.nom.trim() !== "") {
    ecrire("sous-titre", "Répétiteur : " + donnees.reglages.nom.trim());
  } else {
    ecrire("sous-titre", "");
  }

  // Si le bloc « Payer » est ouvert, on le met à jour avec le nouveau solde
  if (!document.getElementById("zone-paiement").hidden) {
    remplirZonePaiement();
  }

  // Le récapitulatif à envoyer est toujours à jour
  document.getElementById("recap-texte").value = construireMessage();

  // Archive et rapports
  afficherArchive();
  afficherRapportMensuel();
  afficherRapportAnnuel();
  afficherSeancesPrevues();
  afficherARattraper();
  afficherCreneaux();

  // Les trois petits chiffres
  ecrire("total-heures", formaterHeures(r.totalHeures));
  ecrire("montant-du", formaterNombre(r.montantDu) + " " + devise);
  ecrire("total-paye", formaterNombre(r.totalPaye) + " " + devise);

  // Les deux listes
  const analyse = analyserCours(cours());
  const aPayer = analyse.seances.filter(function (s) { return s.statut !== "soldee"; });
  remplirListe("liste-seances", aPayer, function (s) {
    const suite = s.statut === "partielle" ? " (reste " + formaterNombre(s.reste) + " " + devise + ")" : "";
    return formaterDate(s.date) + " : " + formaterHeures(s.heures) + suite;
  }, supprimerSeance, "Aucune séance en attente de paiement");
  remplirListe("liste-paiements", donnees.paiements, function (p) {
    return formaterDate(p.date) + " : " + formaterNombre(p.montant) + " " + devise;
  }, supprimerPaiement);
}

// ---------- Suppression (étape 3) ----------

// Supprime une séance après confirmation
function supprimerSeance(id) {
  if (!confirm("Supprimer cette séance ?")) {
    return;   // l'utilisateur a annulé : on ne fait rien
  }
  // filter garde toutes les séances sauf celle qui porte cet id
  cours().seances = cours().seances.filter(function (s) {
    return s.id !== id;
  });
  actualiserDonnees();
  sauvegarder();
  afficherResume();
}

// Supprime un paiement après confirmation
function supprimerPaiement(id) {
  if (!confirm("Supprimer ce paiement ?")) {
    return;
  }
  cours().paiements = cours().paiements.filter(function (p) {
    return p.id !== id;
  });
  actualiserDonnees();
  sauvegarder();
  afficherResume();
}


// ---------- Formulaires (étape 3) ----------

// Date du jour au format "2026-11-30", selon l'heure du téléphone
function dateDuJour() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  // getMonth() commence à 0 (janvier = 0), d'où le +1
  // padStart(2, "0") ajoute un zéro devant : 5 devient "05"
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return annee + "-" + mois + "-" + jour;
}

// Relie un formulaire de la page à la fonction qui enregistre.
// Les deux formulaires (séance, paiement) fonctionnent pareil,
// donc on écrit cette logique une seule fois.
function brancherFormulaire(idFormulaire, idDate, idValeur, actionAjouter) {
  const formulaire = document.getElementById(idFormulaire);
  const champDate = document.getElementById(idDate);
  const champValeur = document.getElementById(idValeur);

  // La date du jour est préremplie
  champDate.value = dateDuJour();

  // Quand on clique sur « Enregistrer »
  formulaire.addEventListener("submit", function (evenement) {
    evenement.preventDefault();   // empêche la page de se recharger

    // On tente d'enregistrer. actionAjouter renvoie true ou false.
    const accepte = actionAjouter(champDate.value, Number(champValeur.value));

    if (accepte) {
      champValeur.value = "";          // on vide le champ pour la prochaine saisie
      champDate.value = dateDuJour();  // et on remet la date du jour
    } else {
      alert("Vérifie la date et la valeur saisie.");
    }
  });
}

brancherFormulaire("form-seance", "seance-date", "seance-heures", function (date, heures) {
  const champ = document.getElementById("seance-rattrapage");
  const accepte = ajouterSeance(date, heures, champ.value);   // le rattrapage vient du champ en plus
  if (accepte) { champ.value = ""; }
  return accepte;
});
brancherFormulaire("form-paiement", "paiement-date", "paiement-montant", ajouterPaiement);


// ---------- Bouton « Payer » (étape 4) ----------

// Montre ou cache le bloc qui indique où envoyer l'argent
function basculerPaiement() {
  const zone = document.getElementById("zone-paiement");
  zone.hidden = !zone.hidden;   // hidden vaut true (caché) ou false (visible)
  if (!zone.hidden) {
    remplirZonePaiement();
  }
}

// Remplit le bloc de paiement avec le solde et le numéro MoMo
function remplirZonePaiement() {
  const r = calculerSolde();
  const reg = donnees.reglages;
  const numero = reg.numeroMomo.trim();
  const boutonCopier = document.getElementById("bouton-copier");

  ecrire("copie-statut", "");   // on efface un ancien message de copie

  // Pas de numéro enregistré : on l'explique au lieu d'afficher un vide
  if (numero === "") {
    ecrire("paiement-consigne", "Le numéro de paiement n'est pas encore renseigné. Le répétiteur peut l'ajouter dans les réglages.");
    ecrire("paiement-numero", "");
    ecrire("paiement-titulaire", "");
    boutonCopier.hidden = true;
    return;
  }

  // Phrase d'introduction selon que quelque chose reste à payer ou non
  if (r.solde > 0) {
    ecrire("paiement-consigne", "Reste à payer : " + formaterNombre(r.solde) + " " + reg.devise + ". Vous pouvez envoyer cette somme ou une partie, au numéro suivant :");
  } else {
    ecrire("paiement-consigne", "Rien à payer pour l'instant. Numéro de paiement :");
  }

  ecrire("paiement-numero", numero);
  ecrire("paiement-titulaire", reg.nomMomo.trim() !== "" ? "Au nom de : " + reg.nomMomo.trim() : "");
  boutonCopier.hidden = false;
}

// Copie le numéro dans le presse-papiers du téléphone
function copierNumero() {
  copierTexte(donnees.reglages.numeroMomo.trim(), "copie-statut", "Numéro copié.");
}

// Copie un texte dans le presse-papiers et écrit le résultat dans l'élément idStatut
function copierTexte(texte, idStatut, messageSucces) {
  const echec = "Copie impossible : faites-la à la main.";

  // navigator.clipboard n'existe que sur les pages sécurisées (https)
  if (navigator.clipboard) {
    navigator.clipboard.writeText(texte).then(
      function () { ecrire(idStatut, messageSucces); },
      function () { ecrire(idStatut, echec); }
    );
  } else {
    ecrire(idStatut, echec);
  }
}


// ---------- Réglages (étape 4) ----------

// Met dans les champs du formulaire les réglages actuels (profil + cours ouvert)
function remplirFormulaireReglages() {
  const c = cours();
  document.getElementById("reg-nom").value = base.profil.nom;
  document.getElementById("reg-devise").value = base.profil.devise;
  document.getElementById("reg-momo").value = base.profil.numeroMomo;
  document.getElementById("reg-momo-nom").value = base.profil.nomMomo;
  document.getElementById("reg-eleve").value = c.eleve;
  document.getElementById("reg-matiere").value = c.matiere;
  document.getElementById("reg-tarif").value = c.tarifHoraire;
  document.getElementById("reg-debut").value = c.dateDebut;
  document.getElementById("reg-fin").value = c.dateFin;
}

// Relie le formulaire des réglages à la sauvegarde
function brancherReglages() {
  document.getElementById("form-reglages").addEventListener("submit", function (evenement) {
    evenement.preventDefault();

    const tarif = Number(document.getElementById("reg-tarif").value);
    const devise = document.getElementById("reg-devise").value.trim();
    if (!(tarif > 0) || devise === "") {
      ecrire("reglages-statut", "Vérifie le tarif et la devise.");
      return;
    }

    // Le profil est commun à tous les cours
    base.profil.nom = document.getElementById("reg-nom").value.trim();
    base.profil.devise = devise;
    base.profil.numeroMomo = document.getElementById("reg-momo").value.trim();
    base.profil.nomMomo = document.getElementById("reg-momo-nom").value.trim();

    // Ces réglages-ci ne concernent que le cours ouvert
    const c = cours();
    c.eleve = document.getElementById("reg-eleve").value.trim();
    c.matiere = document.getElementById("reg-matiere").value.trim();
    c.tarifHoraire = tarif;
    c.dateDebut = document.getElementById("reg-debut").value;
    c.dateFin = document.getElementById("reg-fin").value;

    sauvegarder();
    actualiserDonnees();
    afficherResume();
    ecrire("reglages-statut", "Réglages enregistrés. Les séances déjà saisies gardent leur ancien tarif.");
  });
}

document.getElementById("bouton-payer").addEventListener("click", basculerPaiement);
document.getElementById("bouton-copier").addEventListener("click", copierNumero);
brancherReglages();


// ---------- Écrans et cours multiples (étape 6) ----------

// Montre un seul des trois écrans : "vue-bienvenue", "vue-accueil" ou "vue-cours"
function montrerVue(nom) {
  for (const id of ["vue-bienvenue", "vue-accueil", "vue-cours", "vue-recus", "vue-parent"]) {
    document.getElementById(id).hidden = (id !== nom);
  }
}

// Nom affiché d'un cours : "Maths — Awa" (ou ce qui est renseigné)
function nomDuCours(c) {
  const morceaux = [c.matiere, c.eleve].filter(function (m) { return m && m.trim() !== ""; });
  return morceaux.length > 0 ? morceaux.join(" — ") : "Cours sans nom";
}

// Ce qu'il reste à payer sur un cours (même logique que calculerSolde)
function soldeDuCours(c) {
  const du = c.seances.reduce(function (somme, s) {
    return somme + s.heures * (s.tarif !== undefined ? s.tarif : c.tarifHoraire);
  }, 0);
  const paye = c.paiements.reduce(function (somme, p) { return somme + p.montant; }, 0);
  return du - paye;
}

// Écran d'accueil : la liste des cours et leur solde
function afficherAccueil() {
  coursActif = null;
  donnees = null;
  ecrire("accueil-profil", "Répétiteur : " + base.profil.nom);
  document.getElementById("nc-debut").value = dateDuJour();

  const liste = document.getElementById("liste-cours");
  liste.replaceChildren();
  if (base.cours.length === 0) {
    const vide = document.createElement("li");
    vide.className = "vide";
    vide.textContent = "Aucun cours : créez le premier ci-dessous";
    liste.appendChild(vide);
  }
  for (const c of base.cours) {
    const ligne = document.createElement("li");
    ligne.className = "cliquable";
    const nom = document.createElement("span");
    nom.textContent = nomDuCours(c);
    const solde = document.createElement("strong");
    solde.textContent = formaterNombre(soldeDuCours(c)) + " " + base.profil.devise;
    ligne.appendChild(nom);
    ligne.appendChild(solde);
    ligne.addEventListener("click", function () { ouvrirCours(c.id); });
    liste.appendChild(ligne);
  }
  afficherEmploiDuTemps();
  afficherEtatSauvegarde();
  montrerVue("vue-accueil");
}

// Ouvre un cours : on prépare les données puis on affiche l'écran du cours
function ouvrirCours(id) {
  coursActif = id;
  actualiserDonnees();
  remplirFormulaireReglages();
  document.getElementById("zone-paiement").hidden = true;
  preparerRapports();
  afficherResume();
  montrerVue("vue-cours");
}

// Écran de bienvenue : enregistre le profil du répétiteur
document.getElementById("form-profil").addEventListener("submit", function (evenement) {
  evenement.preventDefault();
  base.profil.nom = document.getElementById("pr-nom").value.trim();
  base.profil.devise = document.getElementById("pr-devise").value.trim();
  base.profil.numeroMomo = document.getElementById("pr-momo").value.trim();
  base.profil.nomMomo = document.getElementById("pr-momo-nom").value.trim();
  sauvegarder();
  afficherAccueil();
});

// Formulaire « Nouveau cours »
document.getElementById("form-cours").addEventListener("submit", function (evenement) {
  evenement.preventDefault();
  const tarif = Number(document.getElementById("nc-tarif").value);
  if (!(tarif > 0)) {
    alert("Vérifie le tarif.");
    return;
  }
  const c = nouveauCours(
    document.getElementById("nc-eleve").value.trim(),
    document.getElementById("nc-matiere").value.trim(),
    tarif,
    document.getElementById("nc-debut").value
  );
  base.cours.push(c);
  sauvegarder();
  document.getElementById("form-cours").reset();
  ouvrirCours(c.id);
});

document.getElementById("bouton-retour").addEventListener("click", afficherAccueil);

// Au démarrage : bienvenue la toute première fois, sinon l'accueil
function demarrer() {
  // Quelqu'un a ouvert un lien de consultation : on affiche le suivi reçu
  if (location.hash.indexOf("#c=") === 0) {
    recevoirLien();
    return;
  }
  if (base.profil.nom !== "") {
    afficherAccueil();                          // un répétiteur
  } else if (Object.keys(lireRecus()).length > 0) {
    afficherRecus();                            // un parent qui a déjà reçu des suivis
  } else {
    montrerVue("vue-bienvenue");                // toute première utilisation
  }
}


// ---------- Récapitulatif à envoyer (étape 5) ----------

// Écrit un nombre d'heures avec la virgule française : 2.5 devient "2,5 h"
function formaterHeures(h) {
  return formaterNombre(arrondir(h)) + " h";
}

// Fabrique le message court envoyé au parent : le solde et le lien de consultation
function construireMessage() {
  const r = calculerSolde();
  const devise = base.profil.devise;
  const lignes = [];
  lignes.push("Bonjour, voici le suivi des cours (" + nomDuCours(cours()) + ") au " + formaterDate(dateDuJour()) + ".");
  if (r.solde > 0) {
    lignes.push("Reste à payer : " + formaterNombre(arrondir(r.solde)) + " " + devise + ".");
  } else if (r.solde < 0) {
    lignes.push("Avance versée : " + formaterNombre(arrondir(-r.solde)) + " " + devise + ".");
  } else {
    lignes.push("Tout est réglé.");
  }
  lignes.push("");
  lignes.push("Détail et paiement : " + construireLien());
  return lignes.join("\n");
}

// Au-delà de cette longueur de lien, on n'ose pas passer par wa.me
// (la limite exacte n'est pas documentée : on reste prudent)
const LIMITE_LIEN = 3000;

// Ouvre WhatsApp avec le message prêt à envoyer.
// Aucun numéro n'est fixé : on choisit le contact dans WhatsApp.
function envoyerTexte(message) {
  const lien = "https://wa.me/?text=" + encodeURIComponent(message);

  // Cas normal : le lien est assez court
  if (lien.length <= LIMITE_LIEN) {
    window.open(lien, "_blank");
    return;
  }

  // Message trop long : on utilise le menu de partage du téléphone s'il existe
  if (navigator.share) {
    // Si l'utilisateur annule le partage, ce n'est pas une erreur à afficher
    navigator.share({ text: message }).catch(function () {});
    return;
  }

  // Dernier recours : on copie le message, à coller dans WhatsApp
  copierTexte(message, "recap-statut", "Message long : il est copié. Ouvrez WhatsApp et collez-le.");
}

// Copie le récapitulatif pour le coller où l'on veut
function copierMessage() {
  copierTexte(construireMessage(), "recap-statut", "Message copié.");
}

document.getElementById("bouton-whatsapp").addEventListener("click", function () {
  envoyerTexte(construireMessage());
});
document.getElementById("bouton-copier-recap").addEventListener("click", copierMessage);


// ---------- Archive et rapports (étape 7) ----------

// Compare deux éléments par date, puis par numéro (ordre chronologique)
function chrono(a, b) {
  return a.date.localeCompare(b.date) || a.id - b.id;
}

// Analyse un cours. Rien n'est stocké : tout se déduit du journal.
// Les paiements règlent les séances de la plus ancienne à la plus récente.
function analyserCours(c) {
  // Séances dans l'ordre, avec leur valeur (heures x tarif de l'époque)
  const seances = [...c.seances].sort(chrono).map(function (s) {
    const tarif = s.tarif !== undefined ? s.tarif : c.tarifHoraire;
    return { id: s.id, date: s.date, heures: s.heures, rattrapage: s.rattrapage || 0, valeur: arrondir(s.heures * tarif) };
  });
  const paiements = [...c.paiements].sort(chrono);
  const totalPaye = paiements.reduce(function (somme, p) { return somme + p.montant; }, 0);

  // Pour chaque séance : la part déjà couverte par l'ensemble des paiements
  let cumul = 0;   // valeur cumulée des séances précédentes
  for (const s of seances) {
    const avant = cumul;
    cumul = arrondir(cumul + s.valeur);
    s.finCumul = cumul;
    const couvert = Math.min(Math.max(arrondir(totalPaye - avant), 0), s.valeur);
    s.reste = arrondir(s.valeur - couvert);
    s.statut = s.reste === 0 ? "soldee" : (couvert > 0 ? "partielle" : "ouverte");
  }

  // Archive : chaque paiement règle les séances qui se terminent dans sa tranche
  let debutTranche = 0;
  const archive = paiements.map(function (p) {
    const finTranche = arrondir(debutTranche + p.montant);
    const reglees = seances.filter(function (s) {
      return s.statut === "soldee" && s.finCumul > debutTranche && s.finCumul <= finTranche;
    });
    debutTranche = finTranche;
    return {
      date: p.date, montant: p.montant,
      heures: reglees.reduce(function (somme, s) { return somme + s.heures; }, 0),
      du: reglees.length > 0 ? reglees[0].date : "",                      // première séance réglée
      au: reglees.length > 0 ? reglees[reglees.length - 1].date : ""      // dernière séance réglée
    };
  });

  return { seances: seances, archive: archive };
}

// Affiche l'archive du cours ouvert
function afficherArchive() {
  dessinerArchive(document.getElementById("liste-archive"),
                  analyserCours(cours()).archive, base.profil.devise);
}

// Dessine une archive : une ligne par paiement, du plus récent au plus ancien
function dessinerArchive(liste, archiveBrute, devise) {
  liste.replaceChildren();
  const archive = [...archiveBrute].reverse();   // copie inversée
  if (archive.length === 0) {
    ajouter(liste, "li", "Rien d'archivé pour l'instant", "vide");
  }
  for (const a of archive) {
    let texte = formaterDate(a.date) + " : " + formaterNombre(a.montant) + " " + devise + " payés";
    if (a.du !== "") {
      texte += " pour " + formaterHeures(a.heures) + (a.du === a.au
        ? " (séance du " + formaterDate(a.du) + ")"
        : " (séances du " + formaterDate(a.du) + " au " + formaterDate(a.au) + ")");
    } else {
      texte += " (acompte : aucune séance soldée pour l'instant)";
    }
    ajouter(liste, "li", texte);
  }
}

// ----- Dates -----

function deuxChiffres(n) { return String(n).padStart(2, "0"); }

// "2026-11-23" devient un objet Date (à midi, pour éviter les décalages d'heure)
function dateDe(iso) {
  const p = iso.split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12);
}

// Un objet Date devient "2026-11-23"
function isoDe(date) {
  return date.getFullYear() + "-" + deuxChiffres(date.getMonth() + 1) + "-" + deuxChiffres(date.getDate());
}

// Le lundi de la semaine d'une date (les semaines vont du lundi au dimanche)
function lundiDe(iso) {
  const d = dateDe(iso);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);   // getDay() : dimanche = 0, donc (jour + 6) % 7 donne lundi = 0
  return isoDe(d);
}

// "2026-11" devient "novembre 2026"
const NOMS_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
                   "août", "septembre", "octobre", "novembre", "décembre"];
function nomDuMois(mois) {
  return NOMS_MOIS[Number(mois.slice(5, 7)) - 1] + " " + mois.slice(0, 4);
}

// "2026-11" devient "2026-12"
function moisSuivant(mois) {
  const a = Number(mois.slice(0, 4));
  const n = Number(mois.slice(5, 7));
  return n === 12 ? (a + 1) + "-01" : a + "-" + deuxChiffres(n + 1);
}

// L'année scolaire d'une date : 2026 signifie septembre 2026 à août 2027
function anneeScolaireDe(iso) {
  const annee = Number(iso.slice(0, 4));
  return Number(iso.slice(5, 7)) >= 9 ? annee : annee - 1;
}

// ----- Affichage des rapports -----

// Ajoute un élément (paragraphe, ligne de liste…) avec du texte dans un conteneur
function ajouter(conteneur, balise, texte, classe) {
  const element = document.createElement(balise);
  element.textContent = texte;
  if (classe) { element.className = classe; }
  conteneur.appendChild(element);
}

// Remplit la liste des années scolaires et choisit le mois courant
function preparerRapports() {
  const c = cours();
  const aujourdhui = dateDuJour();
  document.getElementById("rap-mois").value = aujourdhui.slice(0, 7);

  const courante = anneeScolaireDe(aujourdhui);
  const premiere = c.dateDebut ? Math.min(anneeScolaireDe(c.dateDebut), courante) : courante;
  const choix = document.getElementById("rap-annee");
  choix.replaceChildren();
  for (let a = premiere; a <= courante; a++) {
    const option = document.createElement("option");
    option.value = String(a);
    option.textContent = "Septembre " + a + " – août " + (a + 1);
    choix.appendChild(option);
  }
  choix.value = String(courante);
}

const ICONES = { soldee: "✓", partielle: "◐", ouverte: "•" };

// Rapport d'un mois, semaine par semaine (toutes les semaines qui touchent le mois)
function afficherRapportMensuel() {
  const mois = document.getElementById("rap-mois").value;   // "2026-11"
  dessinerRapportMensuel(document.getElementById("rapport-mensuel"),
                         analyserCours(cours()).seances, mois, base.profil.devise);
}

// Dessine le rapport d'un mois dans "zone" à partir d'une liste de séances.
// Le même dessin sert à l'écran du répétiteur et à celui du parent.
function dessinerRapportMensuel(zone, toutesLesSeances, mois, devise) {
  zone.replaceChildren();
  if (!mois) { return; }

  const seances = toutesLesSeances.filter(function (s) {
    return s.date.slice(0, 7) === mois;
  });

  const dernierJour = new Date(Number(mois.slice(0, 4)), Number(mois.slice(5, 7)), 0, 12);
  let lundi = dateDe(lundiDe(mois + "-01"));
  let numero = 1;
  let totalHeures = 0;
  let totalMontant = 0;

  // On parcourt les lundis, de la première semaine jusqu'à la fin du mois
  while (lundi <= dernierJour) {
    const cle = isoDe(lundi);
    const deLaSemaine = seances.filter(function (s) { return lundiDe(s.date) === cle; });
    const heures = deLaSemaine.reduce(function (somme, s) { return somme + s.heures; }, 0);
    const montant = deLaSemaine.reduce(function (somme, s) { return somme + s.valeur; }, 0);
    totalHeures += heures;
    totalMontant += montant;

    ajouter(zone, "h3", "Semaine " + numero + " (du " + formaterDate(cle) + ") : " + formaterHeures(heures) +
                        (heures > 0 ? " (" + formaterNombre(arrondir(montant)) + " " + devise + ")" : ""));
    if (deLaSemaine.length === 0) {
      ajouter(zone, "p", "Aucune séance", "ligne petit");
    }
    for (const s of deLaSemaine) {
      ajouter(zone, "p", ICONES[s.statut] + " " + formaterDate(s.date) + " : " + formaterHeures(s.heures) +
                         (s.rattrapage > 0 ? " (dont " + formaterHeures(s.rattrapage) + " de rattrapage)" : ""), "ligne");
    }
    lundi.setDate(lundi.getDate() + 7);
    numero++;
  }

  ajouter(zone, "p", "Total " + nomDuMois(mois) + " : " + formaterHeures(totalHeures) +
                     " (" + formaterNombre(arrondir(totalMontant)) + " " + devise + ")", "total");
  ajouter(zone, "p", "✓ payée   ◐ payée en partie   • à payer", "petit");
}

// Rapport d'une année scolaire, mois par mois
function afficherRapportAnnuel() {
  const c = cours();
  const devise = base.profil.devise;
  const zone = document.getElementById("rapport-annuel");
  zone.replaceChildren();
  const annee = Number(document.getElementById("rap-annee").value);
  if (!annee) { return; }

  // L'année va du 1er septembre au 31 août, restreinte par les dates du cours
  const debutAnnee = annee + "-09-01";
  const finAnnee = (annee + 1) + "-08-31";
  const debut = c.dateDebut && c.dateDebut > debutAnnee ? c.dateDebut : debutAnnee;
  let fin = c.dateFin && c.dateFin < finAnnee ? c.dateFin : finAnnee;
  const aujourdhui = dateDuJour();
  if (fin > aujourdhui) { fin = aujourdhui; }   // pas de mois futurs
  ajouter(zone, "p", "Période : du " + formaterDate(debut) + " au " + formaterDate(fin), "petit");

  const seances = analyserCours(c).seances.filter(function (s) {
    return s.date >= debutAnnee && s.date <= finAnnee;
  });
  let totalHeures = 0;
  let totalMontant = 0;
  let mois = debut.slice(0, 7);
  while (mois <= fin.slice(0, 7)) {   // comparer "2026-11" et "2026-12" comme du texte fonctionne
    const duMois = seances.filter(function (s) { return s.date.slice(0, 7) === mois; });
    const heures = duMois.reduce(function (somme, s) { return somme + s.heures; }, 0);
    const montant = duMois.reduce(function (somme, s) { return somme + s.valeur; }, 0);
    totalHeures += heures;
    totalMontant += montant;
    ajouter(zone, "p", nomDuMois(mois) + " : " + formaterHeures(heures) +
                       " (" + formaterNombre(arrondir(montant)) + " " + devise + ")", "ligne");
    mois = moisSuivant(mois);
  }

  const paye = c.paiements
    .filter(function (p) { return p.date >= debutAnnee && p.date <= finAnnee; })
    .reduce(function (somme, p) { return somme + p.montant; }, 0);
  ajouter(zone, "p", "Total : " + formaterHeures(totalHeures) + " (" + formaterNombre(arrondir(totalMontant)) + " " + devise + ")", "total");
  ajouter(zone, "p", "Payé pendant cette année : " + formaterNombre(paye) + " " + devise, "ligne");
}

document.getElementById("rap-mois").addEventListener("change", afficherRapportMensuel);
document.getElementById("rap-annee").addEventListener("change", afficherRapportAnnuel);


// ---------- Lien de consultation et mode parent (étape 8) ----------

// Le lien contient une photo de la situation, encodée dans la partie après le "#".
// Cette partie n'est jamais envoyée à un serveur : elle reste dans le navigateur.

// Texte vers base64 "sûr pour une adresse web" (les accents sont gérés)
function versBase64Url(texte) {
  const octets = new TextEncoder().encode(texte);
  let binaire = "";
  octets.forEach(function (o) { binaire += String.fromCharCode(o); });
  return btoa(binaire).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Le chemin inverse
function depuisBase64Url(codé) {
  let b64 = codé.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) { b64 += "="; }
  const binaire = atob(b64);
  const octets = Uint8Array.from(binaire, function (ch) { return ch.charCodeAt(0); });
  return new TextDecoder().decode(octets);
}

// La photo de la situation du cours ouvert. Les lignes sont des tableaux pour rester courtes :
// seances = [date, heures, valeur, statut, reste]   archive = [date, montant, heures, du, au]
// mois = [mois, heures, montant]
function construireInstantane() {
  const c = cours();
  const analyse = analyserCours(c);
  const r = calculerSolde();
  const aujourdhui = dateDuJour();
  const moisCourant = aujourdhui.slice(0, 7);
  const precedent = dateDe(moisCourant + "-01");
  precedent.setMonth(precedent.getMonth() - 1);
  const moisPrecedent = isoDe(precedent).slice(0, 7);

  // Les séances à payer, plus celles des deux derniers mois (pour le détail par semaine)
  const gardees = analyse.seances.filter(function (s) {
    const m = s.date.slice(0, 7);
    return s.statut !== "soldee" || m === moisCourant || m === moisPrecedent;
  }).map(function (s) { return [s.date, s.heures, s.valeur, s.statut, s.reste, s.rattrapage]; });

  // Totaux de chaque mois de l'année scolaire en cours
  const debutAnnee = anneeScolaireDe(aujourdhui) + "-09-01";
  let m = (c.dateDebut && c.dateDebut > debutAnnee ? c.dateDebut : debutAnnee).slice(0, 7);
  const mois = [];
  while (m <= moisCourant) {
    let h = 0;
    let v = 0;
    for (const s of analyse.seances) {
      if (s.date.slice(0, 7) === m) { h += s.heures; v += s.valeur; }
    }
    mois.push([m, h, arrondir(v)]);
    m = moisSuivant(m);
  }

  return {
    v: 1, id: c.id, date: aujourdhui,
    rep: { nom: base.profil.nom, momo: base.profil.numeroMomo, momoNom: base.profil.nomMomo, devise: base.profil.devise },
    cours: { eleve: c.eleve, matiere: c.matiere },
    tot: { heures: arrondir(r.totalHeures), du: arrondir(r.montantDu), paye: r.totalPaye, solde: arrondir(r.solde) },
    seances: gardees,
    archive: analyse.archive.map(function (a) { return [a.date, a.montant, a.heures, a.du, a.au]; }),
    mois: mois
  };
}

// L'adresse de l'appli + la photo de la situation
function construireLien() {
  return location.href.split("#")[0] + "#c=" + versBase64Url(JSON.stringify(construireInstantane()));
}

// ----- Côté parent -----

const CLE_RECUS = "suivi-heures-recus";   // les suivis reçus, rangés à part des données du répétiteur
let instantaneAffiche = null;

function lireRecus() {
  try {
    return JSON.parse(localStorage.getItem(CLE_RECUS)) || {};
  } catch (erreur) {
    return {};
  }
}

// Vérifie qu'un lien reçu a bien la forme attendue (un lien peut être coupé ou modifié)
function instantaneValide(i) {
  return i && i.v === 1 && i.rep && typeof i.rep.nom === "string" && typeof i.rep.devise === "string" &&
         i.cours && i.tot && typeof i.tot.solde === "number" &&
         Array.isArray(i.seances) && Array.isArray(i.archive) && Array.isArray(i.mois);
}

// Un lien vient d'être ouvert : on lit la photo, on la garde, on l'affiche
function recevoirLien() {
  try {
    const inst = JSON.parse(depuisBase64Url(location.hash.slice(3)));
    if (!instantaneValide(inst)) { throw new Error("lien invalide"); }
    const recus = lireRecus();
    recus[inst.id + "|" + inst.rep.nom] = inst;   // un nouveau lien remplace l'ancien
    localStorage.setItem(CLE_RECUS, JSON.stringify(recus));
    history.replaceState(null, "", location.href.split("#")[0]);   // on retire le "#..." de l'adresse
    afficherInstantane(inst);
  } catch (erreur) {
    alert("Ce lien n'est pas valide ou a été coupé. Demandez-en un nouveau au répétiteur.");
    history.replaceState(null, "", location.href.split("#")[0]);
    demarrer();
  }
}

// Les lignes (tableaux) du lien redeviennent des objets
function versSeance(r) { return { date: r[0], heures: r[1], valeur: r[2], statut: r[3], reste: r[4], rattrapage: r[5] || 0 }; }
function versArchive(r) { return { date: r[0], montant: r[1], heures: r[2], du: r[3], au: r[4] }; }

// Écran « Mes suivis » : la liste des suivis reçus
function afficherRecus() {
  const liste = document.getElementById("liste-recus");
  liste.replaceChildren();
  const recus = Object.values(lireRecus()).filter(instantaneValide)
    .sort(function (a, b) { return b.date.localeCompare(a.date); });
  for (const inst of recus) {
    const ligne = document.createElement("li");
    ligne.className = "cliquable";
    const nom = document.createElement("span");
    nom.textContent = nomDuCours(inst.cours) + " · " + inst.rep.nom;
    const solde = document.createElement("strong");
    solde.textContent = formaterNombre(inst.tot.solde) + " " + inst.rep.devise;
    ligne.appendChild(nom);
    ligne.appendChild(solde);

    // Croix pour retirer ce suivi de la liste
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.className = "supprimer";
    retirer.textContent = "✕";
    retirer.setAttribute("aria-label", "Retirer ce suivi");
    retirer.addEventListener("click", function (evenement) {
      evenement.stopPropagation();   // évite d'ouvrir le suivi en même temps
      if (!confirm("Retirer ce suivi de la liste ?")) { return; }
      const recus = lireRecus();
      delete recus[inst.id + "|" + inst.rep.nom];   // même clé que dans recevoirLien
      localStorage.setItem(CLE_RECUS, JSON.stringify(recus));
      afficherRecus();
    });
    ligne.appendChild(retirer);
    ligne.addEventListener("click", function () { afficherInstantane(inst); });
    liste.appendChild(ligne);
  }
  // Le bouton du bas : un répétiteur revient à ses cours, sinon on propose de devenir répétiteur
  document.getElementById("bouton-je-suis-repetiteur").textContent =
    base.profil.nom !== "" ? "Retour à mes cours" : "Je suis répétiteur";
  montrerVue("vue-recus");
}

// Écran parent : un suivi, en lecture seule
function afficherInstantane(inst) {
  instantaneAffiche = inst;
  const devise = inst.rep.devise;
  ecrire("parent-titre", nomDuCours(inst.cours));
  ecrire("parent-sous-titre", "Répétiteur : " + inst.rep.nom + " · Situation au " + formaterDate(inst.date));
  ecrire("parent-solde-libelle", inst.tot.solde < 0 ? "Avance versée" : "Reste à payer");
  ecrire("parent-solde", formaterNombre(Math.abs(inst.tot.solde)) + " " + devise);
  document.getElementById("parent-zone-paiement").hidden = true;

  // Séances encore à payer (les plus anciennes d'abord)
  const liste = document.getElementById("parent-seances");
  liste.replaceChildren();
  const aPayer = inst.seances.map(versSeance).filter(function (s) { return s.statut !== "soldee"; });
  if (aPayer.length === 0) {
    ajouter(liste, "li", "Aucune séance en attente de paiement", "vide");
  }
  for (const s of aPayer) {
    const suite = s.statut === "partielle" ? " (reste " + formaterNombre(s.reste) + " " + devise + ")" : "";
    ajouter(liste, "li", formaterDate(s.date) + " : " + formaterHeures(s.heures) + suite);
  }

  dessinerArchive(document.getElementById("parent-archive"), inst.archive.map(versArchive), devise);

  document.getElementById("parent-mois").value = inst.date.slice(0, 7);
  dessinerRapportParent();

  // Totaux par mois
  const zone = document.getElementById("parent-totaux");
  zone.replaceChildren();
  let totalHeures = 0;
  let totalMontant = 0;
  for (const ligneMois of inst.mois) {
    totalHeures += ligneMois[1];
    totalMontant += ligneMois[2];
    ajouter(zone, "p", nomDuMois(ligneMois[0]) + " : " + formaterHeures(ligneMois[1]) +
                       " (" + formaterNombre(ligneMois[2]) + " " + devise + ")", "ligne");
  }
  ajouter(zone, "p", "Total : " + formaterHeures(totalHeures) + " (" + formaterNombre(arrondir(totalMontant)) + " " + devise + ")", "total");

  montrerVue("vue-parent");
}

// Le détail du mois choisi, semaine par semaine
function dessinerRapportParent() {
  dessinerRapportMensuel(document.getElementById("parent-rapport"),
                         instantaneAffiche.seances.map(versSeance),
                         document.getElementById("parent-mois").value, instantaneAffiche.rep.devise);
}

// Le bouton « Payer » du parent
function basculerPaiementParent() {
  const zone = document.getElementById("parent-zone-paiement");
  zone.hidden = !zone.hidden;
  if (zone.hidden) { return; }

  const inst = instantaneAffiche;
  const numero = inst.rep.momo.trim();
  const boutonCopier = document.getElementById("parent-bouton-copier");
  ecrire("parent-copie-statut", "");

  if (numero === "") {
    ecrire("parent-consigne", "Le répétiteur n'a pas renseigné de numéro de paiement : contactez-le directement.");
    ecrire("parent-numero", "");
    ecrire("parent-titulaire", "");
    boutonCopier.hidden = true;
    return;
  }
  if (inst.tot.solde > 0) {
    ecrire("parent-consigne", "Reste à payer : " + formaterNombre(inst.tot.solde) + " " + inst.rep.devise +
                              ". Vous pouvez envoyer cette somme ou une partie, au numéro suivant :");
  } else {
    ecrire("parent-consigne", "Rien à payer pour l'instant. Numéro de paiement :");
  }
  ecrire("parent-numero", numero);
  ecrire("parent-titulaire", inst.rep.momoNom.trim() !== "" ? "Au nom de : " + inst.rep.momoNom.trim() : "");
  boutonCopier.hidden = false;
}

document.getElementById("parent-bouton-payer").addEventListener("click", basculerPaiementParent);
document.getElementById("parent-bouton-copier").addEventListener("click", function () {
  copierTexte(instantaneAffiche.rep.momo.trim(), "parent-copie-statut", "Numéro copié.");
});
document.getElementById("parent-mois").addEventListener("change", dessinerRapportParent);
document.getElementById("bouton-retour-recus").addEventListener("click", afficherRecus);
document.getElementById("bouton-je-suis-repetiteur").addEventListener("click", function () {
  if (base.profil.nom !== "") { afficherAccueil(); } else { montrerVue("vue-bienvenue"); }
});
// Un nouveau lien ouvert alors que l'appli est déjà affichée
window.addEventListener("hashchange", function () {
  if (location.hash.indexOf("#c=") === 0) { recevoirLien(); }
});


// ---------- Sauvegarde, restauration, suppression d'un cours (étape 10) ----------

const CLE_META = "suivi-heures-meta";   // petite note : date de la dernière sauvegarde

function lireMeta() {
  try {
    return JSON.parse(localStorage.getItem(CLE_META)) || {};
  } catch (erreur) {
    return {};
  }
}

// Écrit sur l'accueil quand a eu lieu la dernière sauvegarde
function afficherEtatSauvegarde() {
  const derniere = lireMeta().derniereSauvegarde;   // "2026-12-05", ou rien
  let texte = "";
  if (derniere) {
    texte = "Dernière sauvegarde : " + formaterDate(derniere);
    // Nombre de jours écoulés (on arrondit à cause des changements d'heure)
    const jours = Math.round((dateDe(dateDuJour()) - dateDe(derniere)) / 86400000);
    if (jours > 30) { texte += ". Elle date de plus d'un mois : pensez à en refaire une."; }
  } else if (base.cours.length > 0) {
    texte = "Aucune sauvegarde pour l'instant : pensez à en faire une.";
  }
  ecrire("sauvegarde-etat", texte);
}

// Note la date de la sauvegarde qui vient d'être faite
function marquerSauvegarde() {
  const meta = lireMeta();
  meta.derniereSauvegarde = dateDuJour();
  localStorage.setItem(CLE_META, JSON.stringify(meta));
  afficherEtatSauvegarde();
}

// Télécharge un fichier (solution de repli quand le partage n'existe pas)
function telechargerFichier(fichier, quandFini) {
  const adresse = URL.createObjectURL(fichier);
  const lien = document.createElement("a");
  lien.href = adresse;
  lien.download = fichier.name;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(function () { URL.revokeObjectURL(adresse); }, 1000);
  if (quandFini) { quandFini(); }   // par exemple : noter la date de sauvegarde
}

// Crée le fichier de sauvegarde, puis le partage ou le télécharge
function sauvegarderFichier() {
  const contenu = JSON.stringify({
    app: "suivi-heures", format: 1, date: dateDuJour(),
    base: base,            // le profil et tous les cours
    recus: lireRecus()     // les suivis reçus (côté parent)
  });
  const nom = "suivi-heures-" + dateDuJour() + ".json";
  const fichier = new File([contenu], nom, { type: "application/json" });

  // Sur téléphone : menu de partage (WhatsApp, Drive, e-mail...)
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    navigator.share({ files: [fichier], title: nom }).then(marquerSauvegarde, function (erreur) {
      // Si l'utilisateur annule, on ne fait rien ; en cas de vrai problème, on télécharge
      if (erreur && erreur.name !== "AbortError") { telechargerFichier(fichier, marquerSauvegarde); }
    });
    return;
  }
  telechargerFichier(fichier, marquerSauvegarde);
}

// Lit un fichier de sauvegarde et remplace les données du téléphone
function restaurerFichier(fichier) {
  const lecteur = new FileReader();
  lecteur.onload = function () {
    try {
      const contenu = JSON.parse(lecteur.result);
      // On vérifie que c'est bien une sauvegarde de cette appli, au bon format
      if (contenu.app !== "suivi-heures" || !contenu.base || contenu.base.version !== 2 ||
          !contenu.base.profil || !Array.isArray(contenu.base.cours)) {
        throw new Error("fichier invalide");
      }
      for (const c of contenu.base.cours) {
        if (!Array.isArray(c.seances) || !Array.isArray(c.paiements)) { throw new Error("cours invalide"); }
      }
      const date = typeof contenu.date === "string" ? formaterDate(contenu.date) : "date inconnue";
      if (!confirm("Remplacer toutes les données de ce téléphone par cette sauvegarde (" +
                   contenu.base.cours.length + " cours, du " + date + ") ?")) {
        return;
      }
      base = contenu.base;
      sauvegarder();
      localStorage.setItem(CLE_RECUS, JSON.stringify(contenu.recus || {}));
      alert("Sauvegarde restaurée.");
      demarrer();
    } catch (erreur) {
      alert("Ce fichier n'est pas une sauvegarde valide de cette application.");
    }
  };
  lecteur.readAsText(fichier);
}

document.getElementById("bouton-sauvegarder").addEventListener("click", sauvegarderFichier);
document.getElementById("bouton-restaurer").addEventListener("click", function () {
  document.getElementById("fichier-restauration").click();   // ouvre le choix du fichier
});
document.getElementById("fichier-restauration").addEventListener("change", function (evenement) {
  const fichier = evenement.target.files[0];
  if (fichier) { restaurerFichier(fichier); }
  evenement.target.value = "";   // permet de choisir deux fois le même fichier
});

// Efface toutes les données de l'appli sur cet appareil, après une double confirmation.
// On ne supprime que les données de l'appli : les autres sites du même domaine ne sont pas touchés.
document.getElementById("bouton-tout-effacer").addEventListener("click", function () {
  if (!confirm("Effacer TOUTES les données de l'application sur cet appareil (profil, cours, séances, paiements, suivis reçus) ? " +
               "Cette action est irréversible.")) {
    return;
  }
  if (!confirm("Dernière confirmation : tout sera effacé. Continuer ?")) {
    return;
  }
  localStorage.removeItem(CLE_STOCKAGE);
  localStorage.removeItem(CLE_RECUS);
  localStorage.removeItem(CLE_META);
  base = baseVide();          // on repart de zéro en mémoire aussi
  coursActif = null;
  donnees = null;
  instantaneAffiche = null;
  demarrer();                 // retour à l'écran de bienvenue
});

// Supprime le cours ouvert, après confirmation
document.getElementById("bouton-supprimer-cours").addEventListener("click", function () {
  const c = cours();
  if (!confirm("Supprimer définitivement « " + nomDuCours(c) + " » avec toutes ses séances et tous ses paiements ? " +
               "Cette action est irréversible. Pensez à faire une sauvegarde avant.")) {
    return;
  }
  base.cours = base.cours.filter(function (x) { return x.id !== c.id; });
  sauvegarder();
  afficherAccueil();
});


// ---------- Emploi du temps et agenda (étape 12) ----------

const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const CODES_JOURS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];   // codes du format calendrier

// Heure de fin d'un créneau : "17:00" + 2 h donne "19:00"
function heureFin(debut, duree) {
  const p = debut.split(":");
  const total = (Number(p[0]) * 60 + Number(p[1]) + Math.round(duree * 60)) % 1440;
  return deuxChiffres(Math.floor(total / 60)) + ":" + deuxChiffres(total % 60);
}

// La date, dans la semaine qui commence ce lundi, du jour numéro "jour" (1 = lundi)
function dateDeLaSemaine(lundiISO, jour) {
  const d = dateDe(lundiISO);
  d.setDate(d.getDate() + jour - 1);
  return isoDe(d);
}

// Les créneaux d'un cours, triés par jour puis par heure
function creneauxTries(c) {
  return [...(c.creneaux || [])].sort(function (a, b) {
    return a.jour - b.jour || a.debut.localeCompare(b.debut);
  });
}

// ----- Annulations et rattrapages -----

function annulationsDe(c) {
  return c.annulations || [];
}

// Heures annulées, heures déjà rattrapées, et ce qu'il reste à rattraper (jamais négatif).
// Cela n'a aucun effet sur l'argent : seules les séances saisies sont payées.
function heuresARattraper(c) {
  const annulees = annulationsDe(c).reduce(function (somme, a) { return somme + a.heures; }, 0);
  const rattrapees = c.seances.reduce(function (somme, s) { return somme + (s.rattrapage || 0); }, 0);
  return { annulees: annulees, rattrapees: rattrapees, reste: Math.max(0, arrondir(annulees - rattrapees)) };
}

// Écrit la ligne « À rattraper » (vide tant qu'aucune séance n'a été annulée)
function afficherARattraper() {
  const r = heuresARattraper(cours());
  let texte = "";
  if (r.annulees > 0) {
    texte = "À rattraper : " + formaterHeures(r.reste) + " (" + formaterHeures(r.annulees) +
            " annulées, " + formaterHeures(r.rattrapees) + " déjà rattrapées)";
  }
  ecrire("a-rattraper", texte);
}

// ----- Dans un cours : créneaux et séances prévues -----

// La liste des créneaux du cours ouvert, avec une croix pour en retirer un
function afficherCreneaux() {
  const liste = document.getElementById("liste-creneaux");
  liste.replaceChildren();
  const creneaux = creneauxTries(cours());
  if (creneaux.length === 0) {
    ajouter(liste, "li", "Aucun créneau pour l'instant", "vide");
  }
  for (const cr of creneaux) {
    const ligne = document.createElement("li");
    const texte = document.createElement("span");
    texte.textContent = JOURS[cr.jour - 1] + " : " + cr.debut + " à " + heureFin(cr.debut, cr.duree) +
                        " (" + formaterHeures(cr.duree) + ")";
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.className = "supprimer";
    retirer.textContent = "✕";
    retirer.setAttribute("aria-label", "Supprimer ce créneau");
    retirer.addEventListener("click", function () {
      if (!confirm("Supprimer ce créneau ?")) { return; }
      cours().creneaux = cours().creneaux.filter(function (x) { return x.id !== cr.id; });
      sauvegarder();
      afficherResume();
    });
    ligne.appendChild(texte);
    ligne.appendChild(retirer);
    liste.appendChild(ligne);
  }
}

// Les séances prévues la semaine dernière et cette semaine.
// Le bouton « Fait » enregistre la séance avec la durée prévue.
function afficherSeancesPrevues() {
  const c = cours();
  const liste = document.getElementById("liste-prevues");
  liste.replaceChildren();
  const creneaux = creneauxTries(c);
  if (creneaux.length === 0) {
    ajouter(liste, "li", "Aucun créneau : ajoutez-en dans « Emploi du temps du cours »", "vide");
    return;
  }

  const aujourdhui = dateDuJour();
  const lundiCourant = lundiDe(aujourdhui);
  const lundiPrecedent = dateDeLaSemaine(lundiCourant, -6);   // 7 jours avant

  // Toutes les occurrences des deux semaines, dans l'ordre
  const occurrences = [];
  for (const lundi of [lundiPrecedent, lundiCourant]) {
    for (const cr of creneaux) {
      const date = dateDeLaSemaine(lundi, cr.jour);
      if (c.dateDebut && date < c.dateDebut) { continue; }   // avant le début du cours
      if (c.dateFin && date > c.dateFin) { continue; }       // après la fin du cours
      occurrences.push({ date: date, cr: cr });
    }
  }
  occurrences.sort(function (a, b) {
    return a.date.localeCompare(b.date) || a.cr.debut.localeCompare(b.cr.debut);
  });

  for (const o of occurrences) {
    const ligne = document.createElement("li");
    const texte = document.createElement("span");
    texte.textContent = JOURS[o.cr.jour - 1] + " " + formaterDate(o.date) + " : " + o.cr.debut +
                        " (" + formaterHeures(o.cr.duree) + ")";
    ligne.appendChild(texte);
    const boutons = document.createElement("span");
    boutons.className = "boutons";

    // Cette occurrence a-t-elle été annulée ? (même date, même créneau)
    const annulation = annulationsDe(c).find(function (a) { return a.date === o.date && a.creneau === o.cr.id; });
    const dejaSaisie = c.seances.some(function (s) { return s.date === o.date; });

    if (dejaSaisie) {
      ajouter(boutons, "small", "✓ enregistrée");
    } else if (annulation) {
      ajouter(boutons, "small", "annulée");
      const retablir = document.createElement("button");
      retablir.type = "button";
      retablir.className = "annuler";
      retablir.textContent = "Rétablir";
      retablir.addEventListener("click", function () {
        c.annulations = c.annulations.filter(function (a) { return a.id !== annulation.id; });
        sauvegarder();
        afficherResume();
      });
      boutons.appendChild(retablir);
    } else {
      if (o.date <= aujourdhui) {
        const fait = document.createElement("button");
        fait.type = "button";
        fait.className = "fait";
        fait.textContent = "Fait";
        fait.addEventListener("click", function () { ajouterSeance(o.date, o.cr.duree); });
        boutons.appendChild(fait);
      } else {
        ajouter(boutons, "small", "à venir");
      }
      // On peut annuler une séance passée non faite, ou une séance à venir déjà connue comme annulée
      const annuler = document.createElement("button");
      annuler.type = "button";
      annuler.className = "annuler";
      annuler.textContent = "Annulée";
      annuler.addEventListener("click", function () {
        if (!c.annulations) { c.annulations = []; }   // cours créé avant cette fonction
        c.annulations.push({ id: Date.now(), date: o.date, creneau: o.cr.id, heures: o.cr.duree });
        sauvegarder();
        afficherResume();
      });
      boutons.appendChild(annuler);
    }
    ligne.appendChild(boutons);
    liste.appendChild(ligne);
  }
}

document.getElementById("form-creneau").addEventListener("submit", function (evenement) {
  evenement.preventDefault();
  const jour = Number(document.getElementById("cr-jour").value);
  const debut = document.getElementById("cr-debut").value;       // "17:00"
  const duree = Number(document.getElementById("cr-duree").value);
  if (!debut || !(duree > 0)) {
    alert("Vérifie l'heure et la durée.");
    return;
  }
  const c = cours();
  if (!c.creneaux) { c.creneaux = []; }   // cours créé avant l'emploi du temps
  c.creneaux.push({ id: Date.now(), jour: jour, debut: debut, duree: duree });
  sauvegarder();
  document.getElementById("cr-debut").value = "";
  document.getElementById("cr-duree").value = "";
  afficherResume();
});

// ----- Sur l'accueil : emploi du temps complet et export vers l'agenda -----

// Le rappel choisi (en minutes avant le cours) ; 60 par défaut
function rappelEnregistre() {
  return typeof base.profil.rappelMinutes === "number" ? base.profil.rappelMinutes : 60;
}

// La semaine type, tous cours confondus
function afficherEmploiDuTemps() {
  const liste = document.getElementById("liste-emploi");
  liste.replaceChildren();
  document.getElementById("rappel-minutes").value = String(rappelEnregistre());

  const lignes = [];
  for (const c of base.cours) {
    for (const cr of creneauxTries(c)) { lignes.push({ cr: cr, cours: c }); }
  }
  lignes.sort(function (a, b) {
    return a.cr.jour - b.cr.jour || a.cr.debut.localeCompare(b.cr.debut);
  });
  if (lignes.length === 0) {
    ajouter(liste, "li", "Aucun créneau : ajoutez-en dans un cours", "vide");
  }
  for (const l of lignes) {
    ajouter(liste, "li", JOURS[l.cr.jour - 1] + " " + l.cr.debut + "–" + heureFin(l.cr.debut, l.cr.duree) +
                         " · " + nomDuCours(l.cours));
  }
}

// ----- Fichier de calendrier (.ics) -----

// Échappe le texte pour le format calendrier (antislash, point-virgule, virgule, retour à la ligne)
function echapperIcs(texte) {
  return String(texte).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

// "2026-12-08" + "17:00" (+ des minutes) donne "20261208T170000", en heure locale
function dateHeureIcs(iso, heure, minutesEnPlus) {
  const p = heure.split(":");
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)),
                     Number(p[0]), Number(p[1]) + minutesEnPlus);
  return d.getFullYear() + deuxChiffres(d.getMonth() + 1) + deuxChiffres(d.getDate()) + "T" +
         deuxChiffres(d.getHours()) + deuxChiffres(d.getMinutes()) + "00";
}

// La première date, à partir de "depuisISO", qui tombe le jour demandé (1 = lundi)
function prochainJour(depuisISO, jour) {
  const d = dateDe(depuisISO);
  const jourActuel = (d.getDay() + 6) % 7 + 1;   // 1 = lundi ... 7 = dimanche
  d.setDate(d.getDate() + (jour - jourActuel + 7) % 7);
  return isoDe(d);
}

// Fabrique le fichier de calendrier : un événement hebdomadaire par créneau.
// L'heure est « locale » (sans fuseau) : l'agenda utilise celui du téléphone.
function construireIcs(listeCours, rappelMinutes) {
  const lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//suivi-heures//FR", "CALSCALE:GREGORIAN"];
  const maintenant = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");   // ex. 20261206T120000Z
  let nombre = 0;

  for (const c of listeCours) {
    // Les événements commencent aujourd'hui, ou à la date de début si elle est plus tard
    const depart = c.dateDebut && c.dateDebut > dateDuJour() ? c.dateDebut : dateDuJour();
    for (const cr of creneauxTries(c)) {
      const premier = prochainJour(depart, cr.jour);
      if (c.dateFin && premier > c.dateFin) { continue; }
      nombre++;
      lignes.push("BEGIN:VEVENT");
      lignes.push("UID:" + c.id + "-" + cr.id + "@suivi-heures");   // identifiant stable : un nouvel export remplace souvent l'ancien
      lignes.push("DTSTAMP:" + maintenant);
      lignes.push("DTSTART:" + dateHeureIcs(premier, cr.debut, 0));
      lignes.push("DTEND:" + dateHeureIcs(premier, cr.debut, Math.round(cr.duree * 60)));
      lignes.push("RRULE:FREQ=WEEKLY;BYDAY=" + CODES_JOURS[cr.jour - 1] +
                  (c.dateFin ? ";UNTIL=" + c.dateFin.replace(/-/g, "") + "T235959" : ""));
      lignes.push("SUMMARY:" + echapperIcs("Cours : " + nomDuCours(c)));
      if (rappelMinutes > 0) {
        lignes.push("BEGIN:VALARM");
        lignes.push("TRIGGER:-PT" + rappelMinutes + "M");   // avant le début
        lignes.push("ACTION:DISPLAY");
        lignes.push("DESCRIPTION:" + echapperIcs("Cours : " + nomDuCours(c)));
        lignes.push("END:VALARM");
      }
      lignes.push("END:VEVENT");
    }
  }
  lignes.push("END:VCALENDAR");
  return { texte: lignes.join("\r\n") + "\r\n", nombre: nombre };
}

document.getElementById("rappel-minutes").addEventListener("change", function (evenement) {
  base.profil.rappelMinutes = Number(evenement.target.value);
  sauvegarder();
});

document.getElementById("bouton-exporter").addEventListener("click", function () {
  const resultat = construireIcs(base.cours, rappelEnregistre());
  if (resultat.nombre === 0) {
    alert("Aucun créneau à exporter : ajoutez-en dans l'emploi du temps d'un cours.");
    return;
  }
  telechargerFichier(new File([resultat.texte], "emploi-du-temps.ics", { type: "text/calendar" }));
});


// Au chargement de la page
demarrer();

// Active le mode hors ligne et l'installation sur téléphone.
// Cela ne marche que sur une page en https (ou en local pour les tests).
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js");
}

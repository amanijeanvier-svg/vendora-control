/* VENDORA AI — Assistant commercial : base de questions-réponses préparées, cherchées sur le téléphone.
   Ce n'est pas une IA : quand la question est mal comprise, on propose les questions les plus proches.
   Format d'une fiche : [thème, question, autres façons de la demander, réponse]. */
(function (global) {
  "use strict";
  const KB = [
    /* ---- Démarrer ---- */
    ["demarrer", "À quoi sert VENDORA ?", "c'est quoi vendora utilité site application présentation", "VENDORA vous aide à vendre : vous publiez vos produits, les acheteurs commandent en ligne sans créer de compte, et vous suivez les commandes, les clients, le stock et vos résultats au même endroit."],
    ["demarrer", "Comment bien commencer ma boutique ?", "débuter commencer premiers pas étapes par où", "1. « Ma boutique » : nom, description, WhatsApp, ville, livraison.\n2. « Mes produits » : ajoutez au moins 5 produits avec de bonnes photos.\n3. « Marketplace » : copiez le lien de votre boutique.\n4. Partagez-le à vos proches et sur votre statut WhatsApp.\n5. Répondez vite à chaque commande."],
    ["demarrer", "Comment compléter les informations de ma boutique ?", "modifier nom description téléphone ville profil boutique", "Ouvrez « Ma boutique », remplissez le nom, la description, le téléphone WhatsApp et la ville, puis touchez « Enregistrer ma boutique »."],
    ["demarrer", "Que mettre dans la description de ma boutique ?", "écrire présentation texte boutique exemple", "Dites en deux ou trois phrases ce que vous vendez, où vous êtes et ce qui rassure. Exemple : « Sacs et chaussures pour femmes à Abidjan (Cocody). Livraison sous 24 h, vous payez à la réception. »"],
    ["demarrer", "Comment choisir le nom de ma boutique ?", "nom boutique idée", "Choisissez un nom court, facile à dire et à écrire, qui fait penser à ce que vous vendez. Gardez le même nom sur WhatsApp, Facebook et TikTok."],
    ["demarrer", "Comment installer l'application sur mon téléphone ?", "télécharger installer écran d'accueil play store application mobile", "Sur Android, ouvrez le site dans Chrome, puis touchez « Installer l'application » s'il est proposé, ou le menu ⋮ puis « Ajouter à l'écran d'accueil ». VENDORA n'est pas encore sur le Play Store."],
    ["demarrer", "Faut-il Internet pour utiliser VENDORA ?", "hors connexion sans internet données mobiles", "Oui pour les commandes, le stock et les produits : ils viennent de votre compte en ligne. Sans connexion, attendez le retour du réseau avant de confirmer quelque chose."],
    ["demarrer", "Comment voir ma boutique comme un acheteur ?", "aperçu vue client vitrine voir", "Ouvrez « Marketplace », puis « Voir la marketplace comme un acheteur »."],
    ["demarrer", "Comment utiliser V-BOT ?", "robot aide guide visite assistant vbot", "Touchez le robot ou sa niche. Choisissez un bouton ou écrivez ce que vous voulez faire. La « Visite guidée » vous montre chaque rubrique."],
    ["demarrer", "Puis-je passer en mode sombre ?", "thème nuit noir clair couleur apparence", "Oui : touchez la lune 🌙 en haut de l'écran. Touchez à nouveau pour revenir au mode clair."],

    /* ---- Produits ---- */
    ["produits", "Comment ajouter un produit ?", "publier créer nouveau article mettre en vente", "Ouvrez « Mes produits », touchez « Ajouter un produit », mettez le nom, la catégorie, le prix, le stock et les photos, puis enregistrez."],
    ["produits", "Comment modifier un produit ?", "changer prix nom corriger article", "Dans « Mes produits », ouvrez la fiche du produit, changez ce qu'il faut et enregistrez."],
    ["produits", "Comment supprimer un produit ?", "effacer retirer enlever article", "Dans « Mes produits », utilisez le bouton de suppression de la fiche. Un produit lié à des commandes non annulées ne peut pas être supprimé : mettez plutôt son stock à 0."],
    ["produits", "Combien de photos par produit ?", "nombre images plusieurs photos maximum", "Jusqu'à 5 photos par produit. Montrez la face, le dos, un détail, la taille réelle et le produit porté ou utilisé."],
    ["produits", "Pourquoi ma photo est refusée ?", "image trop lourde impossible de lire erreur photo", "La photo doit être une image de moins de 15 Mo. Si elle est refusée, faites-en une capture d'écran ou reprenez-la avec l'appareil photo."],
    ["produits", "Comment prendre de belles photos avec un téléphone ?", "photo lumière fond qualité présenter", "Photographiez le jour, près d'une fenêtre ou dehors à l'ombre. Fond uni (mur, drap), téléphone bien droit, objectif essuyé, pas de flash. Prenez plusieurs angles."],
    ["produits", "Comment écrire une bonne description de produit ?", "texte fiche décrire", "Dites : ce que c'est, la matière ou la marque réelle, les tailles et couleurs, l'état (neuf ou occasion), et pour qui ou quand l'utiliser. Restez honnête : un client déçu ne revient pas."],
    ["produits", "Comment ajouter des tailles et des couleurs ?", "variantes pointure taille couleur options", "Dans la fiche produit, ajoutez des variantes : une taille et/ou une couleur avec son stock. Le bouton de génération crée toutes les combinaisons (60 au maximum)."],
    ["produits", "Comment choisir la catégorie de mon produit ?", "catégorie ranger classer rubrique", "Dans la fiche produit, choisissez la catégorie la plus proche (mode, téléphones, électroménager, livres…). Si rien ne convient, choisissez « Autre (je précise) » et écrivez la vôtre. Les acheteurs filtrent avec ces catégories."],
    ["produits", "Puis-je vendre autre chose que des vêtements ?", "vendre ordinateur livre télé électronique meubles nourriture autre type de produit", "Oui : électronique, électroménager, livres, meubles, beauté, etc. Vendez seulement des produits légaux, que vous avez vraiment, et décrivez leur état."],
    ["produits", "Qu'est-il interdit de vendre ?", "produits interdits illégal contrefaçon médicaments armes", "Ne publiez pas de produits illégaux ou dangereux : contrefaçons, médicaments, armes, drogues, objets volés. VENDORA peut supprimer un compte en cas d'abus."],
    ["produits", "Pourquoi mon produit n'apparaît pas pour les acheteurs ?", "invisible pas visible disparu catalogue", "Vérifiez : le produit est enregistré (connexion établie), son stock est supérieur à 0, et votre formule n'est pas expirée. Actualisez ensuite la marketplace."],
    ["produits", "Puis-je publier un produit sans photo ?", "sans image", "C'est possible, mais un produit sans photo se vend très mal. Ajoutez au moins une photo nette."],
    ["produits", "Comment gérer un produit d'occasion ?", "seconde main friperie usagé état", "Écrivez « Occasion » dans le nom ou la description, précisez l'état et photographiez les défauts. La confiance évite les retours."],

    /* ---- Stock ---- */
    ["stock", "Comment organiser mon stock ?", "gérer stock inventaire quantité", "Mettez le stock à jour après chaque arrivage et chaque vente faite hors du site. Utilisez le stock par taille et couleur, et regardez les alertes de stock bas du tableau de bord."],
    ["stock", "Comment régler l'alerte de stock bas ?", "seuil alerte rupture prévenir", "Ouvrez « Paramètres » et changez « Seuil d'alerte de stock »."],
    ["stock", "Que faire en cas de rupture de stock ?", "plus en stock épuisé terminé", "Mettez le stock à 0 pour éviter des commandes impossibles. Si vous pouvez vous réapprovisionner, notez les clients intéressés et prévenez-les à l'arrivée."],
    ["stock", "Que faire d'un produit qui ne se vend pas ?", "invendu stock dormant ne part pas", "Refaites les photos, réécrivez le titre, comparez le prix, proposez un lot avec un produit qui marche, ou faites une vraie réduction. Ne rachetez pas ce modèle."],
    ["stock", "Quels produits racheter en priorité ?", "réapprovisionner commander fournisseur quoi acheter", "Rachetez d'abord ceux qui partent vite avec une bonne marge. Les statistiques (formule BUSINESS) et vos commandes terminées vous les montrent."],
    ["stock", "Le stock baisse-t-il tout seul ?", "automatique diminue vente commande", "Les commandes passées sur le site tiennent compte du stock. Pour une vente faite en main propre, enregistrez-la ou corrigez le stock vous-même."],

    /* ---- Prix et argent ---- */
    ["prix", "Comment fixer le prix de mes produits ?", "tarif combien vendre calculer prix de vente", "Additionnez : prix d'achat + transport + emballage + petits frais. Ajoutez votre marge. Comparez avec le marché. Vérifiez qu'il reste un gain après la commission VENDORA et les invendus."],
    ["prix", "Comment calculer ma marge et mon bénéfice ?", "gain profit marge bénéfice calcul", "Marge = prix de vente − (prix d'achat + frais). Renseignez le prix d'achat dans chaque fiche : l'application estime alors votre bénéfice. Les clients ne voient jamais ce prix d'achat."],
    ["prix", "Que répondre quand un client dit que c'est trop cher ?", "négocier rabais discuter prix cher réduction demandée", "Restez calme : rappelez ce qu'il obtient (qualité, taille, livraison, paiement à la réception). Proposez un modèle moins cher ou un petit avantage pour deux articles. Ne descendez pas sous votre coût."],
    ["prix", "Comment faire une promotion ?", "solde réduction remise offre", "Choisissez quelques produits, fixez une date de fin et une vraie réduction que votre marge supporte. Changez le prix dans la fiche, puis créez l'affiche dans le Studio publicitaire. N'inventez pas un faux ancien prix."],
    ["prix", "Vaut-il mieux des prix ronds ?", "prix psychologique 4900 5000", "En espèces, des prix faciles à rendre (5 000, 7 500, 10 000) évitent les problèmes de monnaie. 9 900 peut paraître plus doux que 10 000, à condition d'avoir la monnaie."],
    ["prix", "Comment suivre mon argent ?", "comptabilité caisse dépenses recettes argent", "Marquez chaque commande payée, séparez l'argent de la boutique de votre argent personnel, et notez vos dépenses. Chaque semaine, comparez ce qui est entré et sorti."],

    /* ---- Commandes et livraison ---- */
    ["commandes", "Comment traiter une nouvelle commande ?", "commande reçue que faire confirmer", "Ouvrez « Commandes », vérifiez les articles, appelez ou écrivez au client pour confirmer, puis passez la commande à « Confirmée », « En livraison » et enfin « Terminée » quand elle est livrée et payée."],
    ["commandes", "Que signifient les statuts des commandes ?", "en attente confirmée en livraison terminée annulée état", "En attente : à confirmer. Confirmée : vous la préparez. En livraison : le colis est parti. Terminée : livrée. Annulée : abandonnée. Le paiement se note à part : Impayée, Acompte ou Payée."],
    ["commandes", "Comment annuler une commande ?", "annulation refuser", "Dans « Commandes », passez la commande au statut « Annulée » et prévenez le client en lui expliquant pourquoi."],
    ["commandes", "Comment réduire les annulations ?", "client annule annulent éviter commandes annulées", "Confirmez par appel ou WhatsApp juste après la commande, annoncez le délai et les frais de livraison, et livrez vite."],
    ["commandes", "Que faire si le client ne répond pas ?", "injoignable ne décroche pas", "Appelez, puis envoyez un message WhatsApp avec le numéro de commande. N'expédiez pas sans confirmation. Après un délai raisonnable, annulez."],
    ["commandes", "Que faire si le client refuse le colis ?", "refus livraison retour à la porte", "Restez poli, demandez la raison, reprenez le produit et annulez la commande. Pour les clients qui refusent souvent, demandez un acompte."],
    ["commandes", "Comment gérer la livraison ?", "livrer livreur yango coursier envoyer colis", "Vous livrez vous-même ou avec un livreur (Yango, par exemple). Dans « Commandes », « Affecter un livreur » enregistre son nom et les informations à lui copier."],
    ["commandes", "Comment fixer les frais de livraison ?", "prix transport livraison offerte gratuite", "Dans « Ma boutique », indiquez les frais, le montant à partir duquel la livraison est offerte et vos délais. Vérifiez le prix réel chez votre livreur avant d'offrir la livraison."],
    ["commandes", "Comment livrer hors de ma ville ?", "intérieur du pays expédier car gare autre ville", "Envoyez par car ou messagerie et demandez le paiement avant l'envoi par Mobile Money. Gardez le reçu d'expédition et envoyez-le au client."],
    ["commandes", "Comment bien emballer un produit ?", "emballage colis paquet", "Sachet ou carton propre et solide, produit protégé, nom et numéro du client écrits dessus. Un petit mot « Merci » fait revenir."],
    ["commandes", "Comment enregistrer une vente faite hors du site ?", "commande manuelle vente en main propre boutique physique", "Dans « Commandes », créez une nouvelle commande avec le client et le produit. Les commandes saisies à la main restent sur cet appareil : pensez à exporter une sauvegarde."],
    ["commandes", "Comment le client suit-il sa commande ?", "suivi numéro de commande où est mon colis", "Après la commande, l'acheteur garde son numéro et sa page de suivi. Il peut aussi ouvrir « Suivre une commande » dans le menu de la marketplace."],
    ["commandes", "Le client peut-il annuler sa commande ?", "acheteur annuler", "Oui, depuis la page de suivi, tant que la commande est « reçue ». Après, il doit vous contacter."],
    ["commandes", "Comment gérer un retour ou un échange ?", "rembourser remboursement changer taille défaut", "Décidez votre règle (par exemple échange sous 48 h si le produit n'est pas utilisé) et dites-la avant la vente. En cas de défaut réel, échangez ou remboursez et gardez une trace."],

    /* ---- Paiements ---- */
    ["paiements", "Comment mes clients paient-ils ?", "moyens de paiement espèces wave orange money mtn moov", "L'acheteur paie à la réception, directement à vous ou à votre livreur : en espèces, Wave, Orange Money, MTN ou Moov. Cochez vos moyens dans « Ma boutique ». Le site n'encaisse pas cet argent : vérifiez-le dans votre propre application avant de laisser le colis."],
    ["paiements", "Comment gérer les impayés ?", "client doit argent dette crédit pas payé relancer", "Notez chaque paiement, utilisez « Relancer » sur les commandes non soldées, demandez un acompte pour les grosses commandes et évitez le crédit avec un inconnu."],
    ["paiements", "Puis-je demander un acompte ?", "avance avant de livrer", "Oui, surtout pour une grosse commande, un produit sur commande ou un envoi hors de la ville. Notez la commande en « Acompte » et précisez ce qui reste à payer."],
    ["paiements", "Comment éviter les arnaques ?", "faux message de paiement escroc fraude sécurité", "Vérifiez l'argent sur votre propre compte Mobile Money (pas seulement un SMS ou une capture). Ne donnez jamais votre code secret. N'envoyez jamais de « remboursement » avant d'avoir vu l'argent arriver."],

    /* ---- Clients ---- */
    ["clients", "Comment attirer plus de clients ?", "avoir des clients trouver acheteurs faire connaître visibilité", "Publiez de belles photos, partagez une affiche du Studio sur votre statut WhatsApp tous les jours, envoyez votre lien à vos contacts, rejoignez des groupes locaux et répondez très vite."],
    ["clients", "Comment trouver mes premiers clients ?", "premier client premières ventes démarrer aucun client", "1. Listez 30 proches et connaissances et envoyez-leur votre lien avec un message personnel.\n2. Mettez 3 produits sur votre statut chaque jour.\n3. Proposez la livraison offerte à vos 5 premiers clients si votre marge le permet.\n4. Demandez à chacun de vous recommander."],
    ["clients", "Comment vendre avec le statut WhatsApp ?", "whatsapp statut publier story", "Créez l'affiche au format « Statut » dans le Studio. Publiez 2 à 4 statuts par jour, variez les produits, mettez le prix et répondez dans les minutes qui suivent."],
    ["clients", "Comment utiliser WhatsApp Business ?", "whatsapp business catalogue message automatique", "Installez WhatsApp Business (gratuit), mettez le nom de la boutique, l'adresse et les horaires, un message d'accueil et des réponses rapides avec le lien de votre boutique."],
    ["clients", "Comment vendre sur Facebook ?", "facebook page groupe marketplace", "Créez une page, publiez 3 à 5 fois par semaine, partagez dans des groupes de vente de votre ville en respectant leurs règles, et mettez le lien de votre boutique."],
    ["clients", "Comment vendre sur TikTok ?", "tiktok vidéo courte", "Filmez 15 à 30 secondes : montrez le produit dès la première seconde, essayez-le ou utilisez-le, dites le prix et la ville. Publiez souvent et répondez aux commentaires."],
    ["clients", "Comment vendre sur Instagram ?", "instagram reels photos", "Photos soignées, courtes vidéos (reels), prix visible, lien de la boutique dans la bio et quelques hashtags locaux (#Abidjan)."],
    ["clients", "Faut-il payer de la publicité ?", "sponsoriser boost pub payante budget", "Commencez gratuitement (statuts, groupes, bouche-à-oreille). Quand un produit se vend déjà bien, testez un petit budget sur Facebook ou TikTok et comptez les commandes obtenues avant d'augmenter."],
    ["clients", "Comment travailler avec des influenceurs ?", "créateur de contenu promotion partenariat", "Choisissez une petite personne connue dans votre ville, dont le public ressemble à vos clients. Convenez par écrit du prix et des publications, et comptez les ventes obtenues."],
    ["clients", "Comment fidéliser mes clients ?", "faire revenir client régulier fidélité", "Remerciez après chaque achat, demandez si tout va bien, prévenez-les des nouveautés (avec leur accord) et réservez un petit avantage aux clients réguliers."],
    ["clients", "Comment obtenir des recommandations ?", "bouche à oreille parrainage amis", "Après une livraison réussie, demandez au client de partager votre lien. Vous pouvez offrir une petite remise quand son ami commande."],
    ["clients", "Que répondre à « c'est disponible ? »", "disponible réponse message client", "« Oui, disponible ✅ Prix : … Tailles : … Livraison à … sous … Vous payez à la réception. Je vous le réserve ? » Terminez toujours par une question."],
    ["clients", "Comment répondre vite et bien aux clients ?", "message type réponse accueil conversation", "Saluez, donnez le prix et la disponibilité, posez une question (taille ? quartier ?), proposez la suite. Préparez vos réponses fréquentes à l'avance."],
    ["clients", "Que faire face à un client mécontent ?", "plainte fâché réclamation colère", "Laissez-le expliquer, excusez-vous si vous avez fait une erreur, proposez une solution concrète avec un délai, et tenez-le."],
    ["clients", "Comment les clients peuvent-ils laisser un avis ?", "avis note étoiles commentaire", "Après la livraison, l'acheteur peut noter le produit depuis sa page de suivi. Demandez-le gentiment à vos clients satisfaits."],
    ["clients", "Que faire après un mauvais avis ?", "mauvaise note critique négative", "Contactez le client, réglez le problème et améliorez ce qui n'allait pas. N'écrivez jamais de faux avis : cela détruit la confiance."],
    ["clients", "Comment gagner la confiance des acheteurs ?", "rassurer crédibilité sérieux confiance", "Vraies photos, prix clairs, boutique complète, réponses rapides, délais respectés, paiement à la livraison annoncé et avis de vrais clients."],
    ["clients", "Comment voir la liste de mes clients ?", "mes clients coordonnées contacts", "Ouvrez « Mes clients » : vous y trouvez les acheteurs de la marketplace et les clients ajoutés à la main."],

    /* ---- Développer ---- */
    ["ventes", "Comment augmenter mes ventes ?", "vendre plus chiffre d'affaires booster", "Publiez souvent, mettez vos meilleurs produits en avant, proposez des lots, relancez les anciens clients et vérifiez chaque semaine ce qui se vend."],
    ["ventes", "Comment augmenter le panier moyen ?", "vendre plus par client lot pack", "Proposez un produit complémentaire (sac avec chaussures, coque avec téléphone), des lots de 2 ou 3, ou la livraison offerte à partir d'un montant."],
    ["ventes", "Pourquoi je ne vends pas ?", "aucune vente pas de commande visites sans achat", "Vérifiez dans l'ordre : assez de personnes voient-elles vos produits ? les photos donnent-elles envie ? le prix est-il au niveau du marché ? la commande est-elle facile ? Changez une chose à la fois pendant une semaine."],
    ["ventes", "Quoi vendre pour débuter ?", "idée de produit niche quoi vendre commencer un commerce", "Choisissez un produit que vous connaissez, facile à transporter, avec une demande réelle autour de vous. Testez en petite quantité avant d'investir beaucoup."],
    ["ventes", "Comment trouver des fournisseurs ?", "grossiste approvisionnement acheter en gros", "Comparez plusieurs grossistes (Adjamé, Treichville ou en ligne), commencez par une petite commande, vérifiez la qualité en main et notez les prix."],
    ["ventes", "Comment préparer les fêtes et les périodes fortes ?", "noël tabaski ramadan rentrée saint valentin pâques fin d'année", "Préparez le stock 3 à 4 semaines avant, faites des lots cadeaux, annoncez la date limite de livraison et publiez tous les jours la dernière semaine."],
    ["ventes", "Comment me démarquer de la concurrence ?", "concurrent même produit", "Misez sur le service : réponses rapides, livraison sûre, photos réelles, conseils sur la taille. Évitez la guerre des prix qui mange la marge."],
    ["ventes", "Comment faire la publicité d'un produit ?", "créer affiche studio texte publicitaire", "Ouvrez « Studio publicitaire », choisissez votre produit, un style et un format, puis touchez « Créer mon affiche ». Partagez l'image avec le texte proposé."],
    ["ventes", "Comment partager ma boutique ?", "lien boutique envoyer partager catalogue", "Dans « Marketplace », copiez le lien de votre boutique ou touchez « Partager ma boutique sur WhatsApp »."],

    /* ---- Abonnement, commission, grade ---- */
    ["compte", "Quelles sont les formules et leurs prix ?", "abonnement prix combien coûte start essentiel pro business tarif formule", "Voici les formules (le détail est dans « Mon abonnement »)."],
    ["compte", "Comment payer mon abonnement ?", "souscrire renouveler paiement formule wave lien", "Dans « Mon abonnement », choisissez une formule, demandez le lien de paiement ou déclarez votre paiement Mobile Money. VENDORA vérifie puis active la formule."],
    ["compte", "Quand mon abonnement sera-t-il activé ?", "délai activation attente paiement en cours de vérification", "VENDORA vérifie que l'argent est bien reçu avant d'activer, en général en quelques heures. Ne payez pas deux fois : suivez l'état dans « Mon abonnement »."],
    ["compte", "Que se passe-t-il si mon abonnement expire ?", "expiration fin formule non renouvelé produits masqués", "Vos produits et vos données sont conservés. Selon la règle de VENDORA, 7 jours après la fin sans renouvellement les produits peuvent être masqués aux acheteurs ; ils réapparaissent après activation."],
    ["compte", "Qu'est-ce que la formule BUSINESS apporte ?", "avantage business badge statistiques avancées", "BUSINESS donne notamment la page « Statistiques » avancées et le badge BUSINESS sur la boutique. Le badge ne prouve pas l'identité du vendeur."],
    ["compte", "Qu'est-ce que la commission VENDORA ?", "commission pourcentage frais reverser", "C'est la part due à VENDORA sur les commandes de la marketplace livrées et payées. Le taux, le montant dû et le moyen de reverser sont affichés dans « Mon abonnement »."],
    ["compte", "Comment fonctionne mon grade vendeur ?", "grade niveau débutant confirmé expert élite classement", "Le grade, visible dans « Réputation », progresse avec vos ventes réellement livrées et payées et votre fiabilité. Les annulations et mauvaises expériences le font baisser."],
    ["compte", "Où voir mes statistiques ?", "statistiques analyse performances chiffres", "Le tableau de bord montre les chiffres de base. La page « Statistiques » détaillée est réservée à la formule BUSINESS active."],

    /* ---- Compte et problèmes ---- */
    ["aide", "J'ai oublié mon mot de passe", "mot de passe perdu réinitialiser connexion", "Sur l'écran de connexion vendeur, touchez « Mot de passe oublié ? » et suivez l'e-mail reçu. Regardez aussi dans les spams."],
    ["aide", "Je n'ai pas reçu l'e-mail", "mail confirmation pas arrivé spam", "Attendez quelques minutes, vérifiez les spams et l'adresse saisie, puis redemandez l'e-mail."],
    ["aide", "Comment me déconnecter ?", "sortir quitter compte", "Ouvrez « Mon compte », puis « Se déconnecter »."],
    ["aide", "Comment sauvegarder mes données ?", "sauvegarde exporter perdre téléphone", "Dans « Paramètres », touchez « Exporter une sauvegarde » et gardez le fichier en lieu sûr. Vos produits et les commandes de la marketplace sont aussi dans votre compte."],
    ["aide", "Comment changer de téléphone sans perdre mes données ?", "nouveau téléphone transférer", "Connectez-vous avec la même adresse e-mail. Pour les commandes et clients saisis à la main, exportez une sauvegarde sur l'ancien téléphone et restaurez-la sur le nouveau."],
    ["aide", "Comment supprimer mon compte ?", "fermer effacer compte mes données suppression", "Écrivez au support depuis l'adresse de votre compte et demandez la suppression. Terminez d'abord vos commandes et vos paiements : la suppression est définitive."],
    ["aide", "Comment contacter le support VENDORA ?", "assistance aide problème service client contact", "E-mail : amaniakloundjue@gmail.com\nWhatsApp : +225 07 69 50 83 24\nDécrivez le problème et joignez une capture d'écran."],
    ["aide", "L'application est lente ou bloquée", "bug erreur ne marche pas plante chargement", "Vérifiez la connexion, fermez complètement le site et rouvrez-le. Si le problème continue, allez dans « Paramètres » puis « Lancer la vérification » et envoyez une capture au support."],
    ["aide", "Mes données sont-elles protégées ?", "confidentialité sécurité vie privée", "Chaque vendeur n'accède qu'à sa boutique. Utilisez un mot de passe unique et ne le partagez pas. La politique de confidentialité est disponible dans l'application."],
    ["aide", "Êtes-vous une vraie intelligence artificielle ?", "ia robot humain qui es-tu chatgpt", "Non. Je cherche la réponse dans une liste de questions préparées pour les vendeurs. Si je comprends mal, je vous propose les questions les plus proches."]
  ];
  const THEMES = { demarrer: "Démarrer", produits: "Produits", stock: "Stock", prix: "Prix", commandes: "Commandes", paiements: "Paiements", clients: "Clients", ventes: "Vendre plus", compte: "Abonnement", aide: "Aide" };

  /* ---------- Compréhension de la question ---------- */
  const STOP = new Set("a ai au aux avec avoir bien bonjour bonsoir ca ce ces comment dans de des du elle en est et etre faire fais fait faut il j je l la le les leur m ma mais me merci mes moi mon n ne nos notre on ou par pas peux peut plus pour pourquoi puis qu quand que quel quelle quels quelles qui quoi s sa sans se ses si son suis sur svp t ta te tes toi ton tu un une veux voudrais vos votre vous y d c vendora aimerais veut dois doit puis-je est-ce combien mettre fait faut veulent".split(" "));
  const SAME = { acheteur: "client", acheteurs: "client", article: "produit", marchandise: "produit", tarif: "prix", pub: "publicite", affiche: "publicite", image: "photo", cliente: "client", gain: "benefice", profit: "benefice", colis: "livraison", livrer: "livraison", livreur: "livraison", solde: "promotion", promo: "promotion", remise: "promotion", reduction: "promotion", tel: "telephone", portable: "telephone", mobile: "telephone", mdp: "passe", effacer: "supprimer", retirer: "supprimer", enlever: "supprimer", creer: "ajouter", publier: "ajouter", trouver: "attirer", gagner: "attirer", coute: "prix", vendre: "vente" };
  const clean = text => String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\b(l |l)?abon+ement/g, "abonnement").replace(/\bmettre (.{0,25})en vente\b/g, "ajouter $1").trim();
  function stem(word) {
    let w = SAME[word] || word;
    if (w.length > 4) w = w.replace(/(s|x)$/, "");
    w = SAME[w] || w;
    if (w.length > 5) w = w.replace(/(ement|ation|ment|ees|ee|er|ez|e)$/, "");
    return w;
  }
  const tokens = text => [...new Set(clean(text).split(" ").filter(w => w && !STOP.has(w)).map(stem))];

  const INDEX = KB.map(([theme, q, extra, a]) => ({ theme, q, a, clean: clean(q), qt: tokens(q), all: new Set(tokens(q + " " + extra)) }));
  const FREQ = {};
  INDEX.forEach(e => e.all.forEach(t => { FREQ[t] = (FREQ[t] || 0) + 1; }));
  const weight = t => Math.log(1 + INDEX.length / (FREQ[t] || 1));
  const VOCAB = Object.keys(FREQ);
  /* Une faute de frappe d'une lettre est tolérée sur les mots assez longs. */
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const match = t => VOCAB.find(v => v.length >= 4 && near(t, v));
  /* « labonnement » : l'apostrophe oubliée est aussi tolérée. */
  const fix = t => FREQ[t] || t.length < 4 ? t : (match(t) || (/^[ld]/.test(t) && t.length > 5 && (FREQ[t.slice(1)] ? t.slice(1) : match(t.slice(1)))) || t);

  function search(question) {
    const exact = INDEX.find(e => e.clean === clean(question));
    if (exact) return [{ entry: exact, score: 2 }];
    const words = tokens(question).map(fix);
    if (!words.length) return [];
    const total = words.reduce((n, t) => n + weight(t), 0);
    return INDEX.map(entry => {
      let found = 0, inQuestion = 0;
      for (const t of words) if (entry.all.has(t)) { found += weight(t); if (entry.qt.includes(t)) inQuestion += weight(t); }
      const own = entry.qt.reduce((n, t) => n + weight(t), 0) || 1;
      return { entry, score: found / total * 0.7 + inQuestion / total * 0.2 + inQuestion / own * 0.3 };
    }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
  }

  /* { answer, suggestions } */
  function reply(question) {
    const q = clean(question);
    if (/^(bonjour|bonsoir|salut|hello|bjr|slt|coucou)( .{0,12})?$/.test(q)) return { answer: "Bonjour ! Posez-moi votre question sur votre boutique, vos produits, vos clients ou vos ventes.", suggestions: ["Comment bien commencer ma boutique ?", "Comment trouver mes premiers clients ?", "Comment ajouter un produit ?"] };
    if (/^(merci|ok|d accord|super|cool)( .{0,12})?$/.test(q)) return { answer: "Avec plaisir. Bonnes ventes !", suggestions: [] };
    const ranked = search(question);
    const best = ranked[0];
    if (best && best.score >= 0.62) {
      return { answer: best.entry.a, entry: best.entry, suggestions: ranked.slice(1, 4).filter(r => r.score >= 0.35).map(r => r.entry.q) };
    }
    if (best && best.score >= 0.25) return { answer: "Je ne suis pas sûr d'avoir compris. Voulez-vous parler de l'une de ces questions ?", suggestions: ranked.slice(0, 3).map(r => r.entry.q) };
    return { answer: "Je n'ai pas encore de réponse à cette question. Essayez avec des mots simples (par exemple « livraison », « prix », « clients »), choisissez un thème ci-dessus, ou contactez le support : +225 07 69 50 83 24.", suggestions: ["Comment trouver mes premiers clients ?", "Comment contacter le support VENDORA ?"] };
  }

  /* ---------- Écran ---------- */
  function bubble(box, kind, text) {
    const div = document.createElement("div");
    div.className = "chat-message " + kind;
    div.textContent = text;
    box.append(div);
    return div;
  }
  function suggest(box, list) {
    if (!list.length) return;
    const div = document.createElement("div");
    div.className = "assist-sugg";
    list.forEach(q => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = q;
      b.addEventListener("click", () => ask(q));
      div.append(b);
    });
    box.append(div);
  }
  /* Les prix viennent toujours du serveur, jamais d'un texte écrit ici. */
  async function livePlans(node) {
    try {
      const { data: plans, error } = await sb.from("subscription_plans").select("name,price_xof,duration_days,limits").eq("is_active", true).neq("code", "essai").order("display_order");
      if (error || !plans || !plans.length) return;
      node.textContent += "\n\n" + plans.map(p => "• " + p.name + " : " + Number(p.price_xof).toLocaleString("fr-FR") + " FCFA / " + (p.duration_days || 30) + " jours — " + (p.limits && p.limits.max_products != null ? p.limits.max_products + " produits" : "produits illimités")).join("\n");
    } catch (e) { /* le texte renvoie déjà vers « Mon abonnement » */ }
  }
  function ask(question) {
    const box = document.getElementById("chatMessages");
    const result = reply(question);
    bubble(box, "user", question);
    const answer = bubble(box, "bot", result.answer);
    suggest(box, result.suggestions);
    if (result.entry && result.entry.q.startsWith("Quelles sont les formules")) livePlans(answer);
    /* On montre la question et le début de la réponse, pas la fin des propositions. */
    box.scrollTop = Math.max(0, answer.offsetTop - box.offsetTop - 60);
  }
  function sendChat() {
    const input = document.getElementById("chatInput");
    const question = input.value.trim();
    if (!question) return;
    input.value = "";
    ask(question);
  }
  function askAssistant(question) {
    document.getElementById("chatInput").value = question;
    sendChat();
  }

  function init() {
    const cats = document.getElementById("assistCats");
    if (!cats) return;
    Object.entries(THEMES).forEach(([key, label]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label; b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        cats.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        const box = document.getElementById("chatMessages");
        const title = bubble(box, "bot", label + " : touchez une question.");
        suggest(box, INDEX.filter(e => e.theme === key).map(e => e.q));
        box.scrollTop = Math.max(0, title.offsetTop - box.offsetTop - 10);
      });
      cats.append(b);
    });
  }

  global.sendChat = sendChat;
  global.askAssistant = askAssistant;
  global.VendoraAssistant = { reply, size: KB.length, questions: () => KB.map(k => k[1]) };
  init();
})(window);

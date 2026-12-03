# VENDORA CONTROL sur Render — guide pas à pas

## Ce que c'est
Un petit serveur privé (dossier `admin-render/`) : il affiche le panneau d'administration et parle à Supabase avec votre clé SECRÈTE, gardée uniquement dans les variables d'environnement Render. Le site vendeur (GitHub Pages) ne contient plus aucune administration. Votre compte e-mail est un compte simple.
Connexion : un identifiant + un mot de passe que VOUS choisissez (stocké sous forme hachée), session de 8 h, blocage 15 min après 5 échecs.

## Étape 1 — Supabase (un fichier à la fois, dans l'ordre)
1. `supabase/migrations/20261203_009a_admin_par_serveur.sql` : permet au serveur Render d'utiliser les fonctions d'administration. Les vendeurs et visiteurs restent refusés.
2. Faites l'étape 3 et vérifiez que le panneau fonctionne AVANT de lancer la 009b.
3. `supabase/migrations/20261203_009b_retirer_admin_email.sql` : retire la ligne administrateur de amanijeanvier@gmail.com. Le compte, ses boutiques et ses données restent intacts.
Retour arrière : `supabase/retours_arriere/009_retour_arriere.sql`.

## Étape 2 — Créer le mot de passe (sur un ordinateur avec Node, ou me le demander)
`node admin-render/tools/make-password-hash.js "votre mot de passe de 12 caractères ou plus"`
Copiez les deux lignes affichées (ADMIN_PASSWORD_HASH et SESSION_SECRET). Ne les mettez JAMAIS dans GitHub.

## Étape 3 — Render
1. Créez un dépôt GitHub PRIVÉ `vendora-control` et déposez le CONTENU de `admin-render/` (server.js, package.json, render.yaml, dossier public/, dossier tools/).
2. render.com > New > Web Service > choisissez ce dépôt. Runtime Node, Build command : `echo ok`, Start command : `node server.js`, plan Free.
3. Environment > ajoutez 5 variables :
   - `SUPABASE_URL` = https://zxgmnbujnvfmnzfishdg.supabase.co
   - `SUPABASE_SECRET_KEY` = la clé secrète (Supabase > Project Settings > API Keys > « secret » / service_role). JAMAIS ailleurs.
   - `ADMIN_USER` = l'identifiant de votre choix (pas votre e-mail)
   - `ADMIN_PASSWORD_HASH` et `SESSION_SECRET` = les deux valeurs de l'étape 2
4. Déployez, ouvrez l'adresse `https://….onrender.com`, connectez-vous, ouvrez « Système » : « Serveur reconnu comme administrateur : Oui ».

## À savoir (Render gratuit)
- Après 15 min sans visite, Render endort le serveur : la première ouverture prend 30 à 60 secondes. Le panneau seul est concerné : le site vendeur, les commandes et la base Supabase ne dépendent pas de Render.
- Supabase gratuit se met en pause après environ 1 semaine sans aucune activité : le panneau n'empêche pas cela.
- Le plan Render payant évite l'endormissement (décision et achat : les vôtres).

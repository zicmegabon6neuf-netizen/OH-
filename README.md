# OH! — Boutique en ligne

Projet de boutique multis catégories avec identité orange/noir, catalogue public, panier, commande WhatsApp et paiement à la livraison. L'administration se déverrouille avec un code, puis permet de gérer les produits et leurs photos.

## Fonctionnalités
- Catalogue responsive : Mode, Technologie, Beauté, Maison et Autres.
- Recherche, filtres, panier et calcul du total en FCFA.
- Formulaire client (nom, téléphone, adresse, note) puis récapitulatif prérempli dans WhatsApp.
- Aucun paiement en ligne : paiement à la livraison uniquement.
- Administration protégée par session, code défini dans `.env`, limitation des tentatives de connexion et cookie HttpOnly/SameSite.
- Ajout, modification, masquage et suppression des produits avec téléversement d'images.
- Base de données SQLite.

## Installation locale
1. Installer Node.js 20 ou supérieur.
2. Copier `.env.example` vers `.env`.
3. Définir une valeur longue et aléatoire pour `SESSION_SECRET`.
4. Vérifier `WHATSAPP_NUMBER=24162098889` (format international sans `+`).
5. Installer et démarrer :

   ```bash
   npm install
   npm start
   ```
6. Ouvrir `http://localhost:3000`.
7. Définir `ADMIN_CODE` (8 caractères minimum) dans `.env`, puis toucher « Espace administrateur » en bas de page et saisir ce code.

## Mise en production
- Héberger sur un service Node.js avec HTTPS obligatoire.
- Définir `NODE_ENV=production`, `SESSION_SECRET` fort et `BASE_URL` avec le domaine HTTPS.
- Utiliser un stockage persistant pour `data/` et `uploads/`, avec sauvegardes régulières.
- Pour un déploiement derrière un proxy HTTPS, configurer le proxy de confiance Express selon l'hébergeur avant d'activer les cookies `secure`.
- Ajouter une politique de sauvegarde et de conservation des données clients.

## À savoir
Le projet est livré comme code source prêt à installer et personnaliser ; il n'est pas encore publié sur un nom de domaine. Ne partagez jamais vos identifiants. Les commandes sont transmises à WhatsApp : elles ne sont pas automatiquement enregistrées comme commandes dans le tableau de bord dans cette version.

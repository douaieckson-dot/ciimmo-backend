# CIIMMO - Côte d'Ivoire Immobilier

Application mobile et web complète pour la location de biens immobiliers en Côte d'Ivoire.

## 🚀 Démarrage rapide

### 1. Backend

```bash
cd C:\CI-Immo-Backend

# Installer les dépendances
npm install

# Démarrer le serveur
npm start
```

Le serveur sera disponible sur `http://localhost:3000`

### 2. Configuration Firebase (Important!)

1. Allez sur [Firebase Console](https://console.firebase.google.com/)
2. Créez un projet ou sélectionnez un projet existant
3. Allez dans **Project Settings** > **Service Accounts**
4. Cliquez sur **Generate new private key**
5. Copiez le contenu JSON et remplacez les valeurs dans `.env`

```env
FIREBASE_PROJECT_ID=votre-project-id
FIREBASE_PRIVATE_KEY_ID=votre-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=123456789
```

### 3. Mobile (Expo)

```bash
cd C:\CI-Immo

# Réinstaller les dépendances (version compatible)
npm install

# Démarrer Expo
npx expo start
```

## 📱 Générer les applications mobiles

### Android APK
```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
# APK dans: android/app/build/outputs/apk/debug/app-debug.apk
```

### iOS (macOS requis)
```bash
npx expo prebuild --platform ios
cd ios
xcodebuild -workspace CIImmo.xcworkspace -scheme CIImmo -configuration Release -archivePath build/CIImmo.xcarchive archive
```

## 🌐 Structure du projet

```
CIIMMO/
├── C:\CI-Immo\                    # Application mobile (Expo/React Native)
│   ├── src/
│   │   ├── screens/              # Écrans de l'application
│   │   ├── components/            # Composants réutilisables
│   │   ├── navigation/            # Navigation (Stack + Tabs)
│   │   ├── services/             # API et services
│   │   ├── context/              # Contextes React
│   │   └── constants/           # Couleurs, thème
│   └── App.js                   # Point d'entrée
│
├── C:\CI-Immo-Backend\          # Backend (Node.js + Express + Firebase)
│   ├── src/
│   │   ├── controllers/          # Logique métier
│   │   ├── models/              # Modèles de données
│   │   ├── routes/              # Routes API
│   │   ├── middleware/          # Middleware (auth, etc.)
│   │   └── config/              # Configuration Firebase
│   └── server.js                # Point d'entrée
│
└── C:\CI-Immo\preview-property-detail.html  # Prototype web
```

## 🎯 Fonctionnalités

### Utilisateurs
- [x] Inscription/Connexion (Email + Phone OTP)
- [x] Profil utilisateur
- [x] Propriétaire / Locataire

### Biens immobiliers
- [x] Liste des annonces
- [x] Détail d'une annonce
- [x] Recherche avec filtres
- [x] Ajout de favoris
- [x] Publication d'annonce (propriétaire)

### Visite 3D
- [x] Panoramas 360°
- [x] Modèles 3D (.glb/.gltf)
- [x] Intégration Matterport

### Réservation
- [x] Réservation de visite
- [x] Calendrier de disponibilité
- [x] Confirmation/Annulation

### Messages
- [x] Messagerie directe
- [x] Conversation par bien

### Paiements
- [x] Mobile Money (Wave, Orange Money, Moov, MTN)
- [x] Carte bancaire

### Admin
- [x] Tableau de bord
- [x] Validation des annonces
- [x] Gestion des utilisateurs

## 🎨 Design

- **Couleur primaire:** #206530 (Vert)
- **Couleur secondaire:** #F58020 (Orange)
- **Gris:** #CCCCCC

## 📄 Licence

MIT

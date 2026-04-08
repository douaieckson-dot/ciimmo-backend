const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const messageRoutes = require('./routes/messageRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const contractRoutes = require('./routes/contractRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const userRoutes = require('./routes/userRoutes');
const tour3DRoutes = require('./routes/tour3DRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || '*',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tours', tour3DRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: '🏠 CIIMMO API is running',
    tagline: 'Simple. Sûr. Accessible.',
    timestamp: new Date().toISOString()
  });
});

// Complete API Documentation
app.get('/api', (req, res) => {
  res.json({
    name: 'CIIMMO API',
    version: '1.0.0',
    description: 'Backend API for Côte d\'Ivoire Immobilier Platform',
    tagline: 'Simple. Sûr. Accessible.',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Inscription',
        'POST /api/auth/login': 'Connexion par email',
        'POST /api/auth/login/phone': 'Connexion par téléphone',
        'POST /api/auth/forgot-password': 'Mot de passe oublié',
        'GET /api/auth/me': 'Profil utilisateur (authentifié)',
        'POST /api/auth/change-password': 'Changer mot de passe',
        'POST /api/auth/logout': 'Déconnexion'
      },
      properties: {
        'GET /api/properties': 'Liste des propriétés (filtres: type, city, priceMin, priceMax, bedrooms)',
        'GET /api/properties/search': 'Recherche de propriétés',
        'GET /api/properties/:id': 'Détail d\'une propriété',
        'GET /api/properties/owner/my': 'Mes propriétés (propriétaire)',
        'GET /api/properties/owner/stats': 'Statistiques propriétés (propriétaire)',
        'POST /api/properties': 'Créer une propriété (propriétaire)',
        'PUT /api/properties/:id': 'Modifier une propriété (propriétaire)',
        'DELETE /api/properties/:id': 'Supprimer une propriété (propriétaire)',
        'PATCH /api/properties/:id/status': 'Changer statut propriété',
        'GET /api/properties/favorites': 'Mes favoris (authentifié)',
        'POST /api/properties/:id/favorite': 'Ajouter aux favoris',
        'DELETE /api/properties/:id/favorite': 'Retirer des favoris',
        'POST /api/properties/:id/reviews': 'Ajouter un avis',
        'GET /api/properties/:id/reviews': 'Liste des avis'
      },
      messages: {
        'GET /api/messages': 'Liste des conversations (authentifié)',
        'GET /api/messages/:userId': 'Messages avec un utilisateur',
        'POST /api/messages': 'Envoyer un message',
        'POST /api/messages/property/:propertyId': 'Contacter propriétaire d\'une propriété',
        'GET /api/messages/unread/count': 'Nombre de messages non lus',
        'PUT /api/messages/:id/read': 'Marquer comme lu',
        'DELETE /api/messages/:id': 'Supprimer un message'
      },
      reservations: {
        'POST /api/reservations': 'Créer une réservation (locataire)',
        'GET /api/reservations/my': 'Mes réservations (locataire)',
        'GET /api/reservations/owner': 'Réservations de mes propriétés (propriétaire)',
        'PUT /api/reservations/:id/confirm': 'Confirmer une réservation',
        'PUT /api/reservations/:id/cancel': 'Annuler une réservation'
      },
      contracts: {
        'POST /api/contracts': 'Créer un contrat (propriétaire)',
        'GET /api/contracts/tenant': 'Mes contrats (locataire)',
        'GET /api/contracts/owner': 'Mes contrats (propriétaire)',
        'PUT /api/contracts/:id/sign': 'Signer un contrat',
        'PUT /api/contracts/:id/terminate': 'Résilier un contrat'
      },
      invoices: {
        'POST /api/invoices': 'Créer une facture (propriétaire)',
        'GET /api/invoices/tenant': 'Mes factures (locataire)',
        'GET /api/invoices/owner': 'Mes factures (propriétaire)',
        'PUT /api/invoices/:id/pay': 'Marquer facture payée'
      },
      users: {
        'GET /api/users/:id': 'Profil utilisateur',
        'PUT /api/users/profile': 'Modifier mon profil',
        'PUT /api/users/change-password': 'Changer mot de passe'
      },
      tours3d: {
        'GET /api/tours/property/:propertyId': 'Obtenir visite 3D d\'une propriété',
        'GET /api/tours/my': 'Mes visites 3D (authentifié)',
        'POST /api/tours/property/:propertyId/panorama': 'Uploader panorama 360°',
        'POST /api/tours/property/:propertyId/panoramas': 'Uploader plusieurs panoramas',
        'POST /api/tours/property/:propertyId/matterport': 'Lier un lien Matterport',
        'POST /api/tours/property/:propertyId/model': 'Uploader modèle 3D (.glb/.gltf)',
        'DELETE /api/tours/:tourId/panorama/:index': 'Supprimer un panorama',
        'DELETE /api/tours/:tourId': 'Supprimer une visite 3D'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    success: false,
    error: 'Erreur interne du serveur',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'Route non trouvée' 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🏠 CIIMMO Backend API                               ║
║   Côte d'Ivoire Immobilier                              ║
║                                                          ║
║   Server running on: http://localhost:${PORT}             ║
║   Environment: ${process.env.NODE_ENV || 'development'}                        ║
║                                                          ║
║   Documentation: http://localhost:${PORT}/api              ║
║   Health check: http://localhost:${PORT}/api/health       ║
║                                                          ║
║   Simple. Sûr. Accessible.                            ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;

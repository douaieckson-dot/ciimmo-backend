const express = require('express');
const { body, validationResult } = require('express-validator');
const Property = require('../models/Property');
const Favorite = require('../models/Favorite');
const Review = require('../models/Review');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// ==========================================
// ROUTES PUBLIQUES
// ==========================================

// GET /api/properties - Liste des propriétés avec filtres
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      type, 
      city, 
      priceMin, 
      priceMax, 
      bedrooms,
      bathrooms,
      sortBy = 'createdAt',
      order = 'desc'
    } = req.query;
    
    const filters = { type, city, priceMin, priceMax, bedrooms, bathrooms };
    const pagination = { 
      page: parseInt(page), 
      limit: Math.min(parseInt(limit), 50) 
    };
    
    const result = await Property.findAll(filters, pagination, { sortBy, order });
    
    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération des annonces' 
    });
  }
});

// GET /api/properties/search - Recherche
router.get('/search', async (req, res) => {
  try {
    const { q, type, city, priceMin, priceMax } = req.query;
    
    let properties;
    
    if (q) {
      properties = await Property.search(q, { type, city, priceMin, priceMax });
    } else {
      properties = await Property.findAll({ type, city, priceMin, priceMax }, { page: 1, limit: 20 });
      properties = properties.data;
    }
    
    res.json({ success: true, properties });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la recherche' 
    });
  }
});

// GET /api/properties/:id - Détail d'une propriété
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({ 
        success: false,
        error: 'Annonce non trouvée' 
      });
    }

    // Récupérer les infos du propriétaire
    const owner = await User.findById(property.ownerId);
    let ownerInfo = null;
    if (owner) {
      ownerInfo = {
        id: owner.id,
        firstName: owner.firstName,
        lastName: owner.lastName,
        phone: owner.phone,
        avatar: owner.avatar
      };
    }

    // Récupérer les avis
    const reviews = await Review.findByProperty(property.id);

    // Increment views
    await Property.incrementViews(req.params.id);

    res.json({ 
      success: true, 
      property,
      owner: ownerInfo,
      reviews
    });
  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération' 
    });
  }
});

// ==========================================
// ROUTES PRIVÉES - PROPRIÉTAIRE
// ==========================================

// GET /api/properties/owner/my - Mes propriétés
router.get('/owner/my', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'proprietaire') {
      return res.status(403).json({ 
        success: false,
        error: 'Réservé aux propriétaires' 
      });
    }

    const properties = await Property.findByOwner(req.user.userId);
    
    res.json({ success: true, count: properties.length, properties });
  } catch (error) {
    console.error('Get owner properties error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération' 
    });
  }
});

// GET /api/properties/owner/stats - Statistiques
router.get('/owner/stats', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'proprietaire') {
      return res.status(403).json({ success: false, error: 'Réservé aux propriétaires' });
    }

    const properties = await Property.findByOwner(req.user.userId);
    
    const stats = {
      total: properties.length,
      active: properties.filter(p => p.status === 'active').length,
      pending: properties.filter(p => p.status === 'pending').length,
      totalViews: properties.reduce((sum, p) => sum + (p.views || 0), 0),
      totalFavorites: properties.reduce((sum, p) => sum + (p.favorites || 0), 0)
    };

    res.json({ success: true, stats });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// POST /api/properties - Créer une propriété
router.post('/', authMiddleware, [
  body('title').notEmpty().trim().withMessage('Titre requis'),
  body('description').notEmpty().trim().withMessage('Description requise'),
  body('type').isIn(['villa', 'appartement', 'studio', 'maison', 'bureau', 'terrain']).withMessage('Type invalide'),
  body('price').isNumeric().withMessage('Prix requis'),
  body('city').notEmpty().trim().withMessage('Ville requise'),
  body('address').notEmpty().trim().withMessage('Adresse requise')
], validate, async (req, res) => {
  try {
    if (req.user.accountType !== 'proprietaire') {
      return res.status(403).json({ 
        success: false,
        error: 'Seuls les propriétaires peuvent publier des annonces' 
      });
    }

    const {
      title,
      description,
      type,
      price,
      city,
      address,
      bedrooms,
      bathrooms,
      area,
      images,
      features,
      available
    } = req.body;

    const searchKeywords = [
      ...title.toLowerCase().split(' '),
      ...description.toLowerCase().split(' '),
      city.toLowerCase(),
      type.toLowerCase()
    ];

    const property = await Property.create({
      title,
      description,
      type,
      price: parseInt(price),
      city,
      address,
      bedrooms: bedrooms ? parseInt(bedrooms) : 0,
      bathrooms: bathrooms ? parseInt(bathrooms) : 0,
      area: area ? parseInt(area) : 0,
      images: images || [],
      features: features || [],
      available: available !== false,
      ownerId: req.user.userId,
      searchKeywords
    });

    res.status(201).json({
      success: true,
      message: '🎉 Annonce publiée avec succès !',
      property
    });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la création de l\'annonce' 
    });
  }
});

// PUT /api/properties/:id - Modifier une propriété
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ 
        success: false,
        error: 'Annonce non trouvée' 
      });
    }

    if (property.ownerId !== req.user.userId) {
      return res.status(403).json({ 
        success: false,
        error: 'Vous n\'avez pas le droit de modifier cette annonce' 
      });
    }

    // Mise à jour des mots-clés de recherche si nécessaire
    if (req.body.title || req.body.description || req.body.city || req.body.type) {
      req.body.searchKeywords = [
        ...(req.body.title || property.title).toLowerCase().split(' '),
        ...(req.body.description || property.description).toLowerCase().split(' '),
        (req.body.city || property.city).toLowerCase(),
        (req.body.type || property.type).toLowerCase()
      ];
    }

    const updatedProperty = await Property.update(req.params.id, req.body);

    res.json({
      success: true,
      message: '✅ Annonce mise à jour avec succès',
      property: updatedProperty
    });
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la mise à jour' 
    });
  }
});

// DELETE /api/properties/:id - Supprimer une propriété
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ 
        success: false,
        error: 'Annonce non trouvée' 
      });
    }

    if (property.ownerId !== req.user.userId) {
      return res.status(403).json({ 
        success: false,
        error: 'Vous n\'avez pas le droit de supprimer cette annonce' 
      });
    }

    await Property.delete(req.params.id);

    res.json({ 
      success: true,
      message: '🗑️ Annonce supprimée avec succès' 
    });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la suppression' 
    });
  }
});

// PATCH /api/properties/:id/status - Changer le statut
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['active', 'pending', 'sold', 'rented'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false,
        error: 'Statut invalide' 
      });
    }

    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, error: 'Annonce non trouvée' });
    }

    if (property.ownerId !== req.user.userId) {
      return res.status(403).json({ success: false, error: 'Non autorisé' });
    }

    const updatedProperty = await Property.update(req.params.id, { status });

    res.json({ 
      success: true,
      message: 'Statut mis à jour',
      property: updatedProperty 
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// ==========================================
// ROUTES PRIVÉES - FAVORIS
// ==========================================

// GET /api/properties/favorites - Mes favoris
router.get('/user/favorites', authMiddleware, async (req, res) => {
  try {
    const favorites = await Favorite.findByUser(req.user.userId);
    
    const properties = await Promise.all(
      favorites.map(f => Property.findById(f.propertyId))
    );

    res.json({ 
      success: true, 
      count: properties.filter(p => p !== null).length,
      properties: properties.filter(p => p !== null) 
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération des favoris' 
    });
  }
});

// POST /api/properties/:id/favorite - Ajouter aux favoris
router.post('/:id/favorite', authMiddleware, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, error: 'Annonce non trouvée' });
    }

    const favorite = await Favorite.create({
      userId: req.user.userId,
      propertyId: req.params.id
    });

    res.status(201).json({
      success: true,
      message: '❤️ Ajouté aux favoris',
      favorite
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de l\'ajout aux favoris' 
    });
  }
});

// DELETE /api/properties/:id/favorite - Retirer des favoris
router.delete('/:id/favorite', authMiddleware, async (req, res) => {
  try {
    await Favorite.delete(req.user.userId, req.params.id);
    res.json({ success: true, message: '💔 Retiré des favoris' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la suppression des favoris' 
    });
  }
});

// GET /api/properties/:id/favorite/check - Vérifier si favorisé
router.get('/:id/favorite/check', authMiddleware, async (req, res) => {
  try {
    const isFavorite = await Favorite.isFavorite(req.user.userId, req.params.id);
    res.json({ success: true, isFavorite });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// ==========================================
// ROUTES PRIVÉES - AVIS
// ==========================================

// POST /api/properties/:id/reviews - Ajouter un avis
router.post('/:id/reviews', authMiddleware, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Note entre 1 et 5'),
  body('comment').notEmpty().trim().withMessage('Commentaire requis')
], validate, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, error: 'Annonce non trouvée' });
    }

    const { rating, comment } = req.body;

    const review = await Review.create({
      propertyId: req.params.id,
      userId: req.user.userId,
      rating: parseInt(rating),
      comment,
      ownerId: property.ownerId
    });

    res.status(201).json({
      success: true,
      message: '⭐ Avis ajouté avec succès',
      review
    });
  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({ success: false, error: 'Erreur lors de l\'ajout de l\'avis' });
  }
});

// GET /api/properties/:id/reviews - Liste des avis
router.get('/:id/reviews', async (req, res) => {
  try {
    const reviews = await Review.findByProperty(req.params.id);
    
    // Ajouter les infos des utilisateurs
    const reviewsWithUsers = await Promise.all(
      reviews.map(async (review) => {
        const user = await User.findById(review.userId);
        return {
          ...review,
          user: user ? { id: user.id, firstName: user.firstName, lastName: user.lastName, avatar: user.avatar } : null
        };
      })
    );

    res.json({ success: true, reviews: reviewsWithUsers });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

module.exports = router;

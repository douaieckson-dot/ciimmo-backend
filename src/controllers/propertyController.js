const Property = require('../models/Property');
const Favorite = require('../models/Favorite');
const Review = require('../models/Review');
const User = require('../models/User');

class PropertyController {
  
  // ==========================================
  // ROUTES PUBLIQUES
  // ==========================================

  // GET /api/properties - Liste des propriétés avec filtres et pagination
  static async getAll(req, res) {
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
      const options = { sortBy, order };
      
      const result = await Property.findAll(filters, pagination, options);
      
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
  }

  // GET /api/properties/search - Recherche de propriétés
  static async search(req, res) {
    try {
      const { q, type, city, priceMin, priceMax } = req.query;
      
      if (!q || q.length < 2) {
        return res.status(400).json({ 
          success: false,
          error: 'Veuillez entrer au moins 2 caractères pour la recherche' 
        });
      }

      const properties = await Property.search(q, { type, city, priceMin, priceMax });
      
      res.json({ 
        success: true, 
        count: properties.length,
        properties 
      });
    } catch (error) {
      console.error('Search error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la recherche' 
      });
    }
  }

  // GET /api/properties/:id - Détail d'une propriété
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const property = await Property.findById(id);
      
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
          avatar: owner.avatar,
          createdAt: owner.createdAt
        };
      }

      // Récupérer les avis
      const reviews = await Review.findByProperty(property.id);
      const reviewsWithUsers = await Promise.all(
        reviews.map(async (review) => {
          const user = await User.findById(review.userId);
          return {
            ...review,
            user: user ? { 
              id: user.id, 
              firstName: user.firstName, 
              lastName: user.lastName, 
              avatar: user.avatar 
            } : null
          };
        })
      );

      // Increment views
      await Property.incrementViews(id);

      res.json({ 
        success: true, 
        property,
        owner: ownerInfo,
        reviews: reviewsWithUsers
      });
    } catch (error) {
      console.error('Get property error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération' 
      });
    }
  }

  // ==========================================
  // ROUTES PROPRIÉTAIRE
  // ==========================================

  // GET /api/properties/owner/my - Mes propriétés
  static async getMyProperties(req, res) {
    try {
      if (req.user.accountType !== 'proprietaire') {
        return res.status(403).json({ 
          success: false,
          error: 'Réservé aux propriétaires' 
        });
      }

      const properties = await Property.findByOwner(req.user.userId);
      
      res.json({ 
        success: true, 
        count: properties.length,
        properties 
      });
    } catch (error) {
      console.error('Get owner properties error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération' 
      });
    }
  }

  // GET /api/properties/owner/stats - Statistiques
  static async getStats(req, res) {
    try {
      if (req.user.accountType !== 'proprietaire') {
        return res.status(403).json({ 
          success: false,
          error: 'Réservé aux propriétaires' 
        });
      }

      const properties = await Property.findByOwner(req.user.userId);
      
      const stats = {
        total: properties.length,
        active: properties.filter(p => p.status === 'active').length,
        pending: properties.filter(p => p.status === 'pending').length,
        sold: properties.filter(p => p.status === 'sold').length,
        rented: properties.filter(p => p.status === 'rented').length,
        totalViews: properties.reduce((sum, p) => sum + (p.views || 0), 0),
        totalFavorites: properties.reduce((sum, p) => sum + (p.favorites || 0), 0),
        averageRating: reviews.length > 0 
          ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) 
          : 0
      };

      res.json({ success: true, stats });
    } catch (error) {
      console.error('Stats error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération des statistiques' 
      });
    }
  }

  // POST /api/properties - Créer une propriété
  static async create(req, res) {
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

      // Validation
      if (!title || !description || !type || !price || !city || !address) {
        return res.status(400).json({ 
          success: false,
          error: 'Veuillez remplir tous les champs obligatoires' 
        });
      }

      // Créer les mots-clés de recherche
      const searchKeywords = [
        ...title.toLowerCase().split(' '),
        ...description.toLowerCase().split(' '),
        city.toLowerCase(),
        type.toLowerCase()
      ];

      const property = await Property.create({
        title: title.trim(),
        description: description.trim(),
        type,
        price: parseInt(price),
        city: city.trim(),
        address: address.trim(),
        bedrooms: bedrooms ? parseInt(bedrooms) : 0,
        bathrooms: bathrooms ? parseInt(bathrooms) : 0,
        area: area ? parseInt(area) : 0,
        images: images || [],
        features: features || [],
        available: available !== false,
        ownerId: req.user.userId,
        searchKeywords,
        status: 'active'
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
  }

  // PUT /api/properties/:id - Modifier une propriété
  static async update(req, res) {
    try {
      const { id } = req.params;
      const property = await Property.findById(id);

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
        available,
        status
      } = req.body;

      // Mise à jour des données
      const updateData = {};
      if (title) updateData.title = title.trim();
      if (description) updateData.description = description.trim();
      if (type) updateData.type = type;
      if (price) updateData.price = parseInt(price);
      if (city) updateData.city = city.trim();
      if (address) updateData.address = address.trim();
      if (bedrooms !== undefined) updateData.bedrooms = parseInt(bedrooms);
      if (bathrooms !== undefined) updateData.bathrooms = parseInt(bathrooms);
      if (area !== undefined) updateData.area = parseInt(area);
      if (images) updateData.images = images;
      if (features) updateData.features = features;
      if (available !== undefined) updateData.available = available;
      if (status) updateData.status = status;

      // Recalculer les mots-clés si nécessaire
      const newTitle = title || property.title;
      const newDescription = description || property.description;
      const newCity = city || property.city;
      const newType = type || property.type;
      updateData.searchKeywords = [
        ...newTitle.toLowerCase().split(' '),
        ...newDescription.toLowerCase().split(' '),
        newCity.toLowerCase(),
        newType.toLowerCase()
      ];

      const updatedProperty = await Property.update(id, updateData);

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
  }

  // DELETE /api/properties/:id - Supprimer une propriété
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const property = await Property.findById(id);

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

      await Property.delete(id);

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
  }

  // PATCH /api/properties/:id/status - Changer le statut
  static async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const validStatuses = ['active', 'pending', 'sold', 'rented'];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({ 
          success: false,
          error: 'Statut invalide. Options: active, pending, sold, rented' 
        });
      }

      const property = await Property.findById(id);

      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Annonce non trouvée' 
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      const updatedProperty = await Property.update(id, { status });

      res.json({ 
        success: true,
        message: '📋 Statut mis à jour',
        property: updatedProperty 
      });
    } catch (error) {
      console.error('Update status error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la mise à jour du statut' 
      });
    }
  }

  // ==========================================
  // ROUTES FAVORIS
  // ==========================================

  // GET /api/properties/favorites - Mes favoris
  static async getFavorites(req, res) {
    try {
      const favorites = await Favorite.findByUser(req.user.userId);
      
      const properties = await Promise.all(
        favorites.map(f => Property.findById(f.propertyId))
      );

      const validProperties = properties.filter(p => p !== null);

      res.json({ 
        success: true, 
        count: validProperties.length,
        properties: validProperties 
      });
    } catch (error) {
      console.error('Get favorites error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération des favoris' 
      });
    }
  }

  // POST /api/properties/:id/favorite - Ajouter aux favoris
  static async addFavorite(req, res) {
    try {
      const { id } = req.params;
      
      const property = await Property.findById(id);
      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Annonce non trouvée' 
        });
      }

      // Vérifier si déjà en favoris
      const existing = await Favorite.findOne(req.user.userId, id);
      if (existing) {
        return res.json({ 
          success: true,
          message: '❤️ Déjà dans vos favoris',
          isFavorite: true 
        });
      }

      const favorite = await Favorite.create({
        userId: req.user.userId,
        propertyId: id
      });

      // Incrémenter le compteur de favoris
      await Property.update(id, { favorites: (property.favorites || 0) + 1 });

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
  }

  // DELETE /api/properties/:id/favorite - Retirer des favoris
  static async removeFavorite(req, res) {
    try {
      const { id } = req.params;
      
      await Favorite.delete(req.user.userId, id);

      // Décrémenter le compteur de favoris
      const property = await Property.findById(id);
      if (property && property.favorites > 0) {
        await Property.update(id, { favorites: property.favorites - 1 });
      }

      res.json({ 
        success: true,
        message: '💔 Retiré des favoris' 
      });
    } catch (error) {
      console.error('Remove favorite error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la suppression des favoris' 
      });
    }
  }

  // GET /api/properties/:id/favorite/check - Vérifier si en favoris
  static async checkFavorite(req, res) {
    try {
      const { id } = req.params;
      const isFavorite = await Favorite.isFavorite(req.user.userId, id);
      res.json({ success: true, isFavorite });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Erreur' });
    }
  }

  // ==========================================
  // ROUTES AVIS
  // ==========================================

  // POST /api/properties/:id/reviews - Ajouter un avis
  static async addReview(req, res) {
    try {
      const { id } = req.params;
      const { rating, comment } = req.body;

      const property = await Property.findById(id);
      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Annonce non trouvée' 
        });
      }

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ 
          success: false,
          error: 'La note doit être entre 1 et 5' 
        });
      }

      if (!comment || comment.trim().length === 0) {
        return res.status(400).json({ 
          success: false,
          error: 'Le commentaire est requis' 
        });
      }

      const review = await Review.create({
        propertyId: id,
        userId: req.user.userId,
        rating: parseInt(rating),
        comment: comment.trim(),
        ownerId: property.ownerId
      });

      res.status(201).json({
        success: true,
        message: '⭐ Avis ajouté avec succès',
        review
      });
    } catch (error) {
      console.error('Add review error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'ajout de l\'avis' 
      });
    }
  }

  // GET /api/properties/:id/reviews - Liste des avis
  static async getReviews(req, res) {
    try {
      const { id } = req.params;
      const reviews = await Review.findByProperty(id);
      
      const reviewsWithUsers = await Promise.all(
        reviews.map(async (review) => {
          const user = await User.findById(review.userId);
          return {
            ...review,
            user: user ? { 
              id: user.id, 
              firstName: user.firstName, 
              lastName: user.lastName, 
              avatar: user.avatar 
            } : null
          };
        })
      );

      res.json({ 
        success: true,
        count: reviews.length,
        reviews: reviewsWithUsers 
      });
    } catch (error) {
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération des avis' 
      });
    }
  }
}

module.exports = PropertyController;

const Tour3D = require('../models/Tour3D');
const Property = require('../models/Property');

class Tour3DController {
  static async uploadPanorama(req, res) {
    try {
      const { propertyId } = req.params;
      const property = await Property.findById(propertyId);

      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Propriété non trouvée' 
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      if (!req.file) {
        return res.status(400).json({ 
          success: false,
          error: 'Fichier image requis' 
        });
      }

      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ 
          success: false,
          error: 'Format non supporté. Utilisez JPG, PNG ou WebP' 
        });
      }

      if (req.file.size > 10 * 1024 * 1024) {
        return res.status(400).json({ 
          success: false,
          error: 'Fichier trop volumineux (max 10MB)' 
        });
      }

      const result = await Tour3D.uploadPanorama(
        propertyId,
        req.user.userId,
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      await Property.update(propertyId, {
        has3DTour: true,
        tourId: result.tourId
      });

      res.status(201).json({
        success: true,
        message: '📸 Panorama ajouté avec succès',
        ...result
      });
    } catch (error) {
      console.error('Upload panorama error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'upload du panorama' 
      });
    }
  }

  static async uploadMultiplePanoramas(req, res) {
    try {
      const { propertyId } = req.params;
      const property = await Property.findById(propertyId);

      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Propriété non trouvée' 
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ 
          success: false,
          error: 'Aucun fichier uploadé' 
        });
      }

      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      const validFiles = req.files.filter(f => allowedTypes.includes(f.mimetype));

      if (validFiles.length === 0) {
        return res.status(400).json({ 
          success: false,
          error: 'Aucun fichier valide (JPG, PNG, WebP)' 
        });
      }

      let tour = (await Tour3D.findByProperty(propertyId))[0];
      if (!tour) {
        tour = await Tour3D.create({
          propertyId,
          ownerId: req.user.userId,
          panoramaUrls: [],
          matterportUrl: null,
          type: 'panorama'
        });
      }

      const results = [];
      for (const file of validFiles) {
        if (file.size > 10 * 1024 * 1024) continue;
        
        const ext = file.originalname.split('.').pop();
        const safeName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`;
        const filePath = `tours3d/${tour.id}/${safeName}`;

        const bucket = require('../config/db').storage.bucket();
        const gcsFile = bucket.file(filePath);

        await gcsFile.save(file.buffer, {
          metadata: { contentType: file.mimetype }
        });
        await gcsFile.makePublic();

        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
        results.push(publicUrl);
      }

      const panoramaUrls = [...(tour.panoramaUrls || []), ...results];
      await Tour3D.update(tour.id, { panoramaUrls, status: 'active' });

      await Property.update(propertyId, {
        has3DTour: true,
        tourId: tour.id
      });

      res.status(201).json({
        success: true,
        message: `📸 ${results.length} panorama(s) ajouté(s)`,
        tourId: tour.id,
        panoramas: panoramaUrls,
        totalPanoramas: panoramaUrls.length
      });
    } catch (error) {
      console.error('Upload multiple panoramas error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'upload des panoramas' 
      });
    }
  }

  static async setMatterport(req, res) {
    try {
      const { propertyId } = req.params;
      const { matterportUrl } = req.body;

      if (!matterportUrl) {
        return res.status(400).json({ 
          success: false,
          error: 'URL Matterport requise' 
        });
      }

      const property = await Property.findById(propertyId);

      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Propriété non trouvée' 
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      if (!matterportUrl.includes('matterport.com')) {
        return res.status(400).json({ 
          success: false,
          error: 'URL Matterport invalide' 
        });
      }

      const tour = await Tour3D.setMatterportUrl(propertyId, req.user.userId, matterportUrl);

      await Property.update(propertyId, {
        has3DTour: true,
        tourId: tour.id,
        virtualTourURL: matterportUrl
      });

      res.json({
        success: true,
        message: '🔗 Lien Matterport enregistré',
        tour
      });
    } catch (error) {
      console.error('Set matterport error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'enregistrement' 
      });
    }
  }

  static async getTour(req, res) {
    try {
      const { propertyId } = req.params;
      const tours = await Tour3D.findByProperty(propertyId);

      if (tours.length === 0) {
        return res.json({ 
          success: true,
          hasTour: false,
          tour: null 
        });
      }

      const tour = tours[0];
      await Tour3D.incrementViews(tour.id);

      res.json({
        success: true,
        hasTour: true,
        tour
      });
    } catch (error) {
      console.error('Get tour error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération' 
      });
    }
  }

  static async getMyTours(req, res) {
    try {
      const tours = await Tour3D.findByOwner(req.user.userId);
      
      res.json({
        success: true,
        count: tours.length,
        tours
      });
    } catch (error) {
      console.error('Get my tours error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération' 
      });
    }
  }

  static async deletePanorama(req, res) {
    try {
      const { tourId, panoramaIndex } = req.params;
      const tour = await Tour3D.findById(tourId);

      if (!tour) {
        return res.status(404).json({ 
          success: false,
          error: 'Visite non trouvée' 
        });
      }

      if (tour.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      const panoramaUrls = [...tour.panoramaUrls];
      const index = parseInt(panoramaIndex);
      
      if (index < 0 || index >= panoramaUrls.length) {
        return res.status(400).json({ 
          success: false,
          error: 'Index invalide' 
        });
      }

      panoramaUrls.splice(index, 1);

      await Tour3D.update(tourId, { 
        panoramaUrls,
        status: panoramaUrls.length > 0 ? 'active' : 'pending'
      });

      const property = await Property.findById(tour.propertyId);
      if (property) {
        await Property.update(property.id, {
          has3DTour: panoramaUrls.length > 0,
          tourId: panoramaUrls.length > 0 ? tourId : null
        });
      }

      res.json({
        success: true,
        message: '🗑️ Panorama supprimé',
        remainingPanoramas: panoramaUrls.length
      });
    } catch (error) {
      console.error('Delete panorama error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la suppression' 
      });
    }
  }

  static async uploadModel(req, res) {
    try {
      const { propertyId } = req.params;
      const property = await Property.findById(propertyId);

      if (!property) {
        return res.status(404).json({ 
          success: false,
          error: 'Propriété non trouvée' 
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      if (!req.file) {
        return res.status(400).json({ 
          success: false,
          error: 'Fichier 3D requis (.glb ou .gltf)' 
        });
      }

      const allowedTypes = ['model/gltf-binary', 'model/gltf+json', 'application/octet-stream'];
      const allowedExtensions = ['.glb', '.gltf'];
      const ext = req.file.originalname.toLowerCase().split('.').pop();
      
      if (!allowedExtensions.includes(`.${ext}`)) {
        return res.status(400).json({ 
          success: false,
          error: 'Format non supporté. Utilisez .glb ou .gltf' 
        });
      }

      if (req.file.size > 50 * 1024 * 1024) {
        return res.status(400).json({ 
          success: false,
          error: 'Fichier trop volumineux (max 50MB)' 
        });
      }

      const mimeType = ext === 'glb' ? 'model/gltf-binary' : 'model/gltf+json';

      const result = await Tour3D.uploadModel(
        propertyId,
        req.user.userId,
        req.file.buffer,
        req.file.originalname,
        mimeType
      );

      await Property.update(propertyId, {
        has3DTour: true,
        tourId: result.tourId,
        virtualTourURL: result.modelUrl
      });

      res.status(201).json({
        success: true,
        message: '🎮 Modèle 3D uploadé avec succès',
        ...result
      });
    } catch (error) {
      console.error('Upload model error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'upload du modèle 3D' 
      });
    }
  }

  static async deleteTour(req, res) {
    try {
      const { tourId } = req.params;
      const tour = await Tour3D.findById(tourId);

      if (!tour) {
        return res.status(404).json({ 
          success: false,
          error: 'Visite non trouvée' 
        });
      }

      if (tour.ownerId !== req.user.userId) {
        return res.status(403).json({ 
          success: false,
          error: 'Non autorisé' 
        });
      }

      await Tour3D.delete(tourId);

      const property = await Property.findById(tour.propertyId);
      if (property) {
        await Property.update(property.id, {
          has3DTour: false,
          tourId: null,
          virtualTourURL: null
        });
      }

      res.json({
        success: true,
        message: '🗑️ Visite 3D supprimée'
      });
    } catch (error) {
      console.error('Delete tour error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la suppression' 
      });
    }
  }
}

module.exports = Tour3DController;

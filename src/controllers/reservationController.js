const Reservation = require('../models/Reservation');
const Property = require('../models/Property');
const User = require('../models/User');
const Message = require('../models/Message');

class ReservationController {
  static async create(req, res) {
    try {
      const { propertyId, date, timeSlot, phone, notes } = req.body;

      if (!propertyId || !date || !timeSlot) {
        return res.status(400).json({
          success: false,
          error: 'Propriété, date et créneau horaire requis'
        });
      }

      const property = await Property.findById(propertyId);
      if (!property) {
        return res.status(404).json({
          success: false,
          error: 'Propriété non trouvée'
        });
      }

      if (property.ownerId === req.user.userId) {
        return res.status(400).json({
          success: false,
          error: 'Vous ne pouvez pas réserver votre propre bien'
        });
      }

      const isAvailable = await Reservation.checkAvailability(propertyId, date, timeSlot);
      if (!isAvailable) {
        return res.status(400).json({
          success: false,
          error: 'Ce créneau n\'est plus disponible'
        });
      }

      const reservation = await Reservation.create({
        propertyId,
        tenantId: req.user.userId,
        ownerId: property.ownerId,
        date,
        timeSlot,
        phone: phone || req.user.phone,
        notes: notes || '',
        propertyTitle: property.title,
        propertyImage: property.images?.[0] || null,
        tenantName: `${req.user.firstName} ${req.user.lastName}`
      });

      const owner = await User.findById(property.ownerId);
      if (owner?.phone) {
        await Message.create({
          senderId: req.user.userId,
          receiverId: property.ownerId,
          content: `📅 Nouvelle demande de visite!\n\nPropriété: ${property.title}\nDate: ${date}\nHeure: ${timeSlot}\n\nContact: ${phone || req.user.phone}`,
          propertyId,
          conversationId: `${req.user.userId}_${property.ownerId}`,
          participants: [req.user.userId, property.ownerId]
        });
      }

      res.status(201).json({
        success: true,
        message: '✅ Demande de visite envoyée avec succès!',
        reservation
      });
    } catch (error) {
      console.error('Create reservation error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la création de la réservation'
      });
    }
  }

  static async getMyReservations(req, res) {
    try {
      const reservations = await Reservation.findByTenant(req.user.userId);

      const enrichedReservations = await Promise.all(
        reservations.map(async (resv) => {
          const property = await Property.findById(resv.propertyId);
          const owner = await User.findById(resv.ownerId);
          return {
            ...resv,
            property: property ? {
              id: property.id,
              title: property.title,
              images: property.images,
              address: property.address,
              city: property.city,
              price: property.price
            } : null,
            owner: owner ? {
              id: owner.id,
              firstName: owner.firstName,
              lastName: owner.lastName,
              phone: owner.phone,
              avatar: owner.avatar
            } : null
          };
        })
      );

      res.json({
        success: true,
        count: reservations.length,
        reservations: enrichedReservations
      });
    } catch (error) {
      console.error('Get my reservations error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération'
      });
    }
  }

  static async getOwnerReservations(req, res) {
    try {
      const reservations = await Reservation.findByOwner(req.user.userId);

      const enrichedReservations = await Promise.all(
        reservations.map(async (resv) => {
          const property = await Property.findById(resv.propertyId);
          const tenant = await User.findById(resv.tenantId);
          return {
            ...resv,
            property: property ? {
              id: property.id,
              title: property.title,
              images: property.images,
              address: property.address
            } : null,
            tenant: tenant ? {
              id: tenant.id,
              firstName: tenant.firstName,
              lastName: tenant.lastName,
              phone: tenant.phone,
              avatar: tenant.avatar
            } : null
          };
        })
      );

      res.json({
        success: true,
        count: reservations.length,
        reservations: enrichedReservations
      });
    } catch (error) {
      console.error('Get owner reservations error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération'
      });
    }
  }

  static async getPropertyReservations(req, res) {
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

      const reservations = await Reservation.findByProperty(propertyId);

      res.json({
        success: true,
        count: reservations.length,
        reservations
      });
    } catch (error) {
      console.error('Get property reservations error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération'
      });
    }
  }

  static async confirm(req, res) {
    try {
      const { id } = req.params;
      const reservation = await Reservation.findById(id);

      if (!reservation) {
        return res.status(404).json({
          success: false,
          error: 'Réservation non trouvée'
        });
      }

      if (reservation.ownerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Non autorisé'
        });
      }

      const updated = await Reservation.updateStatus(id, 'confirmed');

      await Message.create({
        senderId: req.user.userId,
        receiverId: reservation.tenantId,
        content: `✅ Votre demande de visite a été confirmée!\n\nPropriété: ${reservation.propertyTitle}\nDate: ${reservation.date}\nHeure: ${reservation.timeSlot}\n\nÀ bientôt!`,
        propertyId: reservation.propertyId,
        conversationId: `${req.user.userId}_${reservation.tenantId}`,
        participants: [req.user.userId, reservation.tenantId]
      });

      res.json({
        success: true,
        message: '✓ Réservation confirmée',
        reservation: updated
      });
    } catch (error) {
      console.error('Confirm reservation error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la confirmation'
      });
    }
  }

  static async cancel(req, res) {
    try {
      const { id } = req.params;
      const reservation = await Reservation.findById(id);

      if (!reservation) {
        return res.status(404).json({
          success: false,
          error: 'Réservation non trouvée'
        });
      }

      if (reservation.tenantId !== req.user.userId && reservation.ownerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Non autorisé'
        });
      }

      const updated = await Reservation.updateStatus(id, 'cancelled');

      const canceller = reservation.tenantId === req.user.userId ? 'locataire' : 'propriétaire';
      const otherUserId = canceller === 'locataire' ? reservation.ownerId : reservation.tenantId;

      await Message.create({
        senderId: req.user.userId,
        receiverId: otherUserId,
        content: `❌ Visite annulée\n\nPropriété: ${reservation.propertyTitle}\nDate: ${reservation.date}\nHeure: ${reservation.timeSlot}\n\nAnnulée par: ${canceller}`,
        propertyId: reservation.propertyId,
        conversationId: `${req.user.userId}_${otherUserId}`,
        participants: [req.user.userId, otherUserId]
      });

      res.json({
        success: true,
        message: '✕ Réservation annulée',
        reservation: updated
      });
    } catch (error) {
      console.error('Cancel reservation error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de l\'annulation'
      });
    }
  }

  static async complete(req, res) {
    try {
      const { id } = req.params;
      const reservation = await Reservation.findById(id);

      if (!reservation) {
        return res.status(404).json({
          success: false,
          error: 'Réservation non trouvée'
        });
      }

      if (reservation.ownerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Non autorisé'
        });
      }

      const updated = await Reservation.updateStatus(id, 'completed');

      res.json({
        success: true,
        message: '✓ Visite terminée',
        reservation: updated
      });
    } catch (error) {
      console.error('Complete reservation error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la mise à jour'
      });
    }
  }

  static async getStats(req, res) {
    try {
      const stats = await Reservation.getStatsByOwner(req.user.userId);
      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Get stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des statistiques'
      });
    }
  }

  static async getAvailableSlots(req, res) {
    try {
      const { propertyId, date } = req.query;

      if (!propertyId || !date) {
        return res.status(400).json({
          success: false,
          error: 'Propriété et date requis'
        });
      }

      const allSlots = [
        '08:00', '09:00', '10:00', '11:00', '12:00',
        '14:00', '15:00', '16:00', '17:00', '18:00'
      ];

      const reservations = await Reservation.findByProperty(propertyId);
      const bookedSlots = reservations
        .filter(r => r.date === date && ['pending', 'confirmed'].includes(r.status))
        .map(r => r.timeSlot);

      const availableSlots = allSlots.filter(slot => !bookedSlots.includes(slot));

      res.json({
        success: true,
        date,
        availableSlots,
        bookedSlots
      });
    } catch (error) {
      console.error('Get available slots error:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des créneaux'
      });
    }
  }
}

module.exports = ReservationController;

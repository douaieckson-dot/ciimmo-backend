const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const Property = require('../models/Property');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// ==========================================
// ROUTES PUBLIQUES (Authentification requise)
// ==========================================

// GET /api/messages - Toutes les conversations de l'utilisateur
router.get('/', authMiddleware, async (req, res) => {
  try {
    const conversations = await Message.findUserConversations(req.user.userId);
    
    // Enrichir avec les infos des autres utilisateurs
    const enrichedConversations = await Promise.all(
      conversations.map(async (conv) => {
        const otherUserId = conv.participants.find(id => id !== req.user.userId);
        const otherUser = await User.findById(otherUserId);
        const property = conv.propertyId ? await Property.findById(conv.propertyId) : null;
        
        return {
          ...conv,
          otherUser: otherUser ? {
            id: otherUser.id,
            firstName: otherUser.firstName,
            lastName: otherUser.lastName,
            avatar: otherUser.avatar,
            phone: otherUser.phone
          } : null,
          property: property ? {
            id: property.id,
            title: property.title,
            images: property.images
          } : null
        };
      })
    );

    res.json({ 
      success: true, 
      conversations: enrichedConversations 
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération des conversations' 
    });
  }
});

// GET /api/messages/:userId - Conversation avec un utilisateur
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    const messages = await Message.findConversation(req.user.userId, userId);
    
    // Marquer comme lu
    const conversationId = [req.user.userId, userId].sort().join('_');
    await Message.markAsRead(conversationId, req.user.userId);
    
    // Récupérer les infos de l'autre utilisateur
    const otherUser = await User.findById(userId);
    
    // Pagination
    const start = (parseInt(page) - 1) * parseInt(limit);
    const paginatedMessages = messages.slice(start, start + parseInt(limit));

    res.json({ 
      success: true,
      messages: paginatedMessages,
      otherUser: otherUser ? {
        id: otherUser.id,
        firstName: otherUser.firstName,
        lastName: otherUser.lastName,
        avatar: otherUser.avatar,
        phone: otherUser.phone
      } : null,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: messages.length,
        totalPages: Math.ceil(messages.length / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de la récupération des messages' 
    });
  }
});

// ==========================================
// ROUTES PRIVÉES - MESSAGERIE
// ==========================================

// POST /api/messages - Envoyer un message
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { receiverId, content, propertyId } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({ 
        success: false,
        error: 'Destinataire et contenu requis' 
      });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Le message ne peut pas être vide' 
      });
    }

    // Vérifier que le destinataire existe
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ 
        success: false,
        error: 'Destinataire non trouvé' 
      });
    }

    const conversationId = [req.user.userId, receiverId].sort().join('_');

    const message = await Message.create({
      senderId: req.user.userId,
      receiverId,
      content: content.trim(),
      propertyId: propertyId || null,
      conversationId,
      participants: [req.user.userId, receiverId],
      read: false
    });

    // Récupérer les infos de l'expéditeur
    const sender = await User.findById(req.user.userId);

    res.status(201).json({
      success: true,
      message: '✉️ Message envoyé avec succès !',
      data: {
        ...message,
        sender: {
          id: sender.id,
          firstName: sender.firstName,
          lastName: sender.lastName,
          avatar: sender.avatar
        }
      }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de l\'envoi du message' 
    });
  }
});

// POST /api/messages/property/:propertyId - Contacter le propriétaire d'une propriété
router.post('/property/:propertyId', authMiddleware, async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { content } = req.body;

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ 
        success: false,
        error: 'Propriété non trouvée' 
      });
    }

    // Ne pas envoyer de message à soi-même
    if (property.ownerId === req.user.userId) {
      return res.status(400).json({ 
        success: false,
        error: 'Vous ne pouvez pas vous envoyer un message à vous-même' 
      });
    }

    const conversationId = [req.user.userId, property.ownerId].sort().join('_');

    const message = await Message.create({
      senderId: req.user.userId,
      receiverId: property.ownerId,
      content: content || `Bonjour, je suis intéressé(e) par votre bien : "${property.title}"`,
      propertyId,
      conversationId,
      participants: [req.user.userId, property.ownerId],
      read: false
    });

    res.status(201).json({
      success: true,
      message: '✉️ Message envoyé au propriétaire !',
      data: message
    });
  } catch (error) {
    console.error('Property message error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur lors de l\'envoi du message' 
    });
  }
});

// PUT /api/messages/:id/read - Marquer comme lu
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message non trouvé' });
    }

    // Vérifier que l'utilisateur est le destinataire
    if (message.receiverId !== req.user.userId) {
      return res.status(403).json({ success: false, error: 'Non autorisé' });
    }

    await Message.markAsRead(message.conversationId, req.user.userId);

    res.json({ success: true, message: '✓ Message marqué comme lu' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// GET /api/messages/unread/count - Nombre de messages non lus
router.get('/unread/count', authMiddleware, async (req, res) => {
  try {
    const conversations = await Message.findUserConversations(req.user.userId);
    
    // Compter les messages non lus où l'utilisateur est le destinataire
    let unreadCount = 0;
    conversations.forEach(conv => {
      if (conv.receiverId === req.user.userId && !conv.read) {
        unreadCount++;
      }
    });

    res.json({ success: true, unreadCount });
  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// DELETE /api/messages/:id - Supprimer un message (expéditeur seulement)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message non trouvé' });
    }

    // Vérifier que l'utilisateur est l'expéditeur
    if (message.senderId !== req.user.userId) {
      return res.status(403).json({ 
        success: false,
        error: 'Vous ne pouvez supprimer que vos propres messages' 
      });
    }

    await Message.delete(id);

    res.json({ success: true, message: '🗑️ Message supprimé' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// ==========================================
// EXPORTER LES ROUTES
// ==========================================
module.exports = router;

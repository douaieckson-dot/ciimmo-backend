const Message = require('../models/Message');
const { authMiddleware } = require('../middleware/authMiddleware');

class MessageController {
  // Get user's conversations
  static async getConversations(req, res) {
    try {
      const conversations = await Message.findUserConversations(req.user.userId);
      res.json({ success: true, conversations });
    } catch (error) {
      console.error('Get conversations error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération des conversations' 
      });
    }
  }

  // Get conversation with another user
  static async getConversation(req, res) {
    try {
      const { userId } = req.params;
      const messages = await Message.findConversation(req.user.userId, userId);
      res.json({ success: true, messages });
    } catch (error) {
      console.error('Get conversation error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la récupération des messages' 
      });
    }
  }

  // Send message
  static async sendMessage(req, res) {
    try {
      const { receiverId, content, propertyId } = req.body;

      if (!receiverId || !content) {
        return res.status(400).json({ 
          success: false,
          error: 'Destinataire et contenu requis' 
        });
      }

      const conversationId = [req.user.userId, receiverId].sort().join('_');

      const message = await Message.create({
        senderId: req.user.userId,
        receiverId,
        content,
        propertyId: propertyId || null,
        conversationId,
        participants: [req.user.userId, receiverId]
      });

      res.status(201).json({
        success: true,
        message: 'Message envoyé',
        data: message
      });
    } catch (error) {
      console.error('Send message error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'envoi du message' 
      });
    }
  }

  // Mark messages as read
  static async markAsRead(req, res) {
    try {
      const { conversationId } = req.params;
      await Message.markAsRead(conversationId, req.user.userId);
      res.json({ success: true });
    } catch (error) {
      console.error('Mark as read error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la mise à jour' 
      });
    }
  }

  // Delete message
  static async deleteMessage(req, res) {
    try {
      const { id } = req.params;
      await Message.delete(id);
      res.json({ success: true, message: 'Message supprimé' });
    } catch (error) {
      console.error('Delete message error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la suppression' 
      });
    }
  }
}

module.exports = MessageController;

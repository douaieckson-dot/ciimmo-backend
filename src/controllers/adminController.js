const User = require('../models/User');
const Property = require('../models/Property');
const Reservation = require('../models/Reservation');
const Message = require('../models/Message');

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

exports.getAllProperties = async (req, res) => {
  try {
    const properties = await Property.find();
    res.json({ success: true, count: properties.length, properties });
  } catch (error) {
    console.error('Get all properties error:', error);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

exports.verifyProperty = async (req, res) => {
  try {
    const property = await Property.findByIdAndUpdate(
      req.params.id, 
      { verified: true, status: 'active' }, 
      { new: true }
    );
    
    if (!property) {
      return res.status(404).json({ success: false, error: 'Propriété non trouvée' });
    }
    
    res.json({ success: true, message: 'Annonce vérifiée', property });
  } catch (error) {
    console.error('Verify property error:', error);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

exports.getAllReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find();
    res.json({ success: true, count: reservations.length, reservations });
  } catch (error) {
    console.error('Get all reservations error:', error);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

exports.getAllMessages = async (req, res) => {
  try {
    const messages = await Message.find();
    res.json({ success: true, count: messages.length, messages });
  } catch (error) {
    console.error('Get all messages error:', error);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
};

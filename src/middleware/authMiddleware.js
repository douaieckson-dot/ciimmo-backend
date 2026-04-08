const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token non fourni' });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(
      token, 
      process.env.JWT_SECRET || 'ciimmo-secret-key-2025'
    );

    // Add user to request
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expiré' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token invalide' });
    }
    return res.status(401).json({ error: 'Non autorisé' });
  }
};

// Optional auth - doesn't fail if no token
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'ciimmo-secret-key-2025');
      req.user = decoded;
    }
  } catch (error) {
    // Ignore errors for optional auth
  }
  next();
};

// Check if user is owner
const ownerOnly = (req, res, next) => {
  if (req.user && req.user.accountType === 'proprietaire') {
    return next();
  }
  return res.status(403).json({ error: 'Réservé aux propriétaires' });
};

// Check if user is tenant
const tenantOnly = (req, res, next) => {
  if (req.user && req.user.accountType === 'locataire') {
    return next();
  }
  return res.status(403).json({ error: 'Réservé aux locataires' });
};

module.exports = {
  authMiddleware,
  optionalAuth,
  ownerOnly,
  tenantOnly
};

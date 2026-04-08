const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'ciimmo-secret-key-2025';
const JWT_EXPIRES_IN = '30d';

class AuthController {
  // Register new user
  static async register(req, res) {
    try {
      const { email, password, phone, accountType, firstName, lastName } = req.body;

      // Validate required fields
      if (!email || !password || !phone || !accountType) {
        return res.status(400).json({ 
          error: 'Veuillez remplir tous les champs obligatoires' 
        });
      }

      // Check if email exists
      const existingEmail = await User.findByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ 
          error: 'Cet email est déjà utilisé' 
        });
      }

      // Check if phone exists
      const existingPhone = await User.findByPhone(phone);
      if (existingPhone) {
        return res.status(400).json({ 
          error: 'Ce numéro de téléphone est déjà utilisé' 
        });
      }

      // Validate account type
      if (!['locataire', 'proprietaire'].includes(accountType)) {
        return res.status(400).json({ 
          error: 'Type de compte invalide' 
        });
      }

      // Validate password length
      if (password.length < 6) {
        return res.status(400).json({ 
          error: 'Le mot de passe doit contenir au moins 6 caractères' 
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await User.create({
        email,
        password: hashedPassword,
        phone,
        accountType,
        firstName: firstName || '',
        lastName: lastName || '',
        status: 'active',
        avatar: '',
        createdAt: new Date().toISOString()
      });

      // Generate JWT
      const token = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          accountType: user.accountType 
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      // Remove password from response
      delete user.password;

      res.status(201).json({
        success: true,
        message: 'Inscription réussie ! Bienvenue sur CIIMMO',
        user,
        token
      });

    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de l\'inscription' 
      });
    }
  }

  // Login with email
  static async login(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ 
          error: 'Veuillez remplir tous les champs' 
        });
      }

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ 
          error: 'Email ou mot de passe incorrect' 
        });
      }

      // Check password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ 
          error: 'Email ou mot de passe incorrect' 
        });
      }

      // Check if account is active
      if (user.status !== 'active') {
        return res.status(401).json({ 
          error: 'Votre compte a été désactivé' 
        });
      }

      // Generate JWT
      const token = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          accountType: user.accountType 
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      // Remove password from response
      delete user.password;

      res.json({
        success: true,
        message: 'Connexion réussie ! Bienvenue sur CIIMMO',
        user,
        token
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la connexion' 
      });
    }
  }

  // Login with phone
  static async loginWithPhone(req, res) {
    try {
      const { phone, password } = req.body;

      if (!phone || !password) {
        return res.status(400).json({ 
          error: 'Veuillez remplir tous les champs' 
        });
      }

      // Find user
      const user = await User.findByPhone(phone);
      if (!user) {
        return res.status(401).json({ 
          error: 'Numéro de téléphone ou mot de passe incorrect' 
        });
      }

      // Check password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ 
          error: 'Numéro de téléphone ou mot de passe incorrect' 
        });
      }

      // Check if account is active
      if (user.status !== 'active') {
        return res.status(401).json({ 
          error: 'Votre compte a été désactivé' 
        });
      }

      // Generate JWT
      const token = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          accountType: user.accountType 
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      // Remove password from response
      delete user.password;

      res.json({
        success: true,
        message: 'Connexion réussie ! Bienvenue sur CIIMMO',
        user,
        token
      });

    } catch (error) {
      console.error('Login phone error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Erreur lors de la connexion' 
      });
    }
  }

  // Logout
  static async logout(req, res) {
    res.json({
      success: true,
      message: 'Déconnexion réussie'
    });
  }

  // Get current user
  static async getCurrentUser(req, res) {
    try {
      const user = await User.findById(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ 
          error: 'Utilisateur non trouvé' 
        });
      }

      delete user.password;
      res.json({ success: true, user });

    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ 
        error: 'Erreur lors de la récupération du profil' 
      });
    }
  }

  // Forgot password
  static async forgotPassword(req, res) {
    try {
      const { email } = req.body;

      const user = await User.findByEmail(email);
      
      // Always return success to prevent email enumeration
      if (!user) {
        return res.json({ 
          success: true,
          message: 'Si cet email existe, vous recevrez un lien de réinitialisation' 
        });
      }

      // TODO: Generate reset token and send email
      // For now, just return success
      res.json({ 
        success: true,
        message: 'Si cet email existe, vous recevrez un lien de réinitialisation' 
      });

    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ 
        error: 'Erreur lors de la demande de réinitialisation' 
      });
    }
  }

  // Change password
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      const user = await User.findById(req.user.userId);
      
      // Verify current password
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ 
          error: 'Mot de passe actuel incorrect' 
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password
      await User.update(req.user.userId, { password: hashedPassword });

      res.json({ 
        success: true,
        message: 'Mot de passe modifié avec succès' 
      });

    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ 
        error: 'Erreur lors de la modification du mot de passe' 
      });
    }
  }
}

module.exports = AuthController;

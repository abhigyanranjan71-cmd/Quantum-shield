import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { AuditLog } from '../models/AuditLog.js';
import { env } from '../config/env.js';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters').optional(),
  industry: z.enum(['Financial Services', 'Healthcare', 'Defense & Aerospace', 'Technology', 'Other']).optional()
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

function generateToken(user) {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export async function register(req, res, next) {
  try {
    const { name, email, password, organizationName, industry } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email address already exists.'
      });
    }

    // Create organization
    const org = await Organization.create({
      name: organizationName || `${name}'s Organization`,
      industry: industry || 'Technology',
      contactEmail: email
    });

    // Hash password with bcrypt
    const passwordHash = await User.hashPassword(password);

    // Create user (first registered user in an organization is ADMIN)
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'ADMIN',
      organizationId: org._id
    });

    const token = generateToken(user);

    await AuditLog.create({
      organizationId: org._id,
      userId: user._id,
      userEmail: user.email,
      action: 'USER_REGISTERED',
      targetType: 'AUTH',
      targetId: user._id.toString(),
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: {
            id: org._id,
            name: org.name,
            industry: org.industry
          }
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .populate('organizationId');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email address or password.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email address or password.'
      });
    }

    // Update lastLogin
    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user);
    const org = user.organizationId;

    await AuditLog.create({
      organizationId: org ? org._id : user.organizationId,
      userId: user._id,
      userEmail: user.email,
      action: 'USER_LOGIN',
      targetType: 'AUTH',
      targetId: user._id.toString(),
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization: org ? {
            id: org._id,
            name: org.name,
            industry: org.industry
          } : null
        }
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id).populate('organizationId');
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.'
      });
    }

    const org = user.organizationId;

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: org ? {
          id: org._id,
          name: org.name,
          industry: org.industry,
          settings: org.settings
        } : null
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res) {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
}

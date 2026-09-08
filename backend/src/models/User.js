import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required'],
    select: false
  },
  name: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  role: {
    type: String,
    enum: ['ADMIN', 'SECURITY_ENGINEER', 'AUDITOR'],
    default: 'SECURITY_ENGINEER',
    index: true
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  lastLogin: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.passwordHash;
      delete ret.__v;
      return ret;
    }
  }
});

// Compare entered password with stored hash
userSchema.methods.comparePassword = async function(plaintextPassword) {
  return bcrypt.compare(plaintextPassword, this.passwordHash);
};

// Static helper to hash passwords with salt rounds
userSchema.statics.hashPassword = async function(plaintextPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plaintextPassword, salt);
};

export const User = mongoose.model('User', userSchema);

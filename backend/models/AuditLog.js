import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'USER_LOGIN',
        'USER_LOGOUT',
        'USER_REGISTER',
        'ROLE_CHANGED',
        'POST_CREATED',
        'POST_UPDATED',
        'POST_DELETED',
        'UNAUTHORIZED_ACCESS_ATTEMPT',
      ],
      index: true,
    },
    resourceType: {
      type: String,
      enum: ['User', 'Post', 'Auth'],
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    correlationId: {
      type: String,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

// Index for common queries
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

// Static method to create audit log
auditLogSchema.statics.log = async function(data) {
  try {
    await this.create(data);
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
import mongoose from 'mongoose';
import xss from 'xss';

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
      index: 'text',
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      maxlength: [10000, 'Content cannot exceed 10000 characters'],
      index: 'text',
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      index: true,
    },
    tags: [{
      type: String,
      trim: true,
      lowercase: true,
    }],
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastEditedAt: {
      type: Date,
    },
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Compound index for efficient queries
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ status: 1, createdAt: -1 });

// Text index for search functionality
postSchema.index({ title: 'text', content: 'text' });

// Sanitize input before saving
postSchema.pre('save', function(next) {
  if (this.isModified('title')) {
    this.title = xss(this.title);
  }
  if (this.isModified('content')) {
    this.content = xss(this.content);
  }
  next();
});

// Virtual for checking if post is editable
postSchema.virtual('isEditable').get(function() {
  const now = new Date();
  const hoursSinceCreation = (now - this.createdAt) / (1000 * 60 * 60);
  return hoursSinceCreation < 24; // Posts can only be edited within 24 hours
});

// Static method to get posts with filters
postSchema.statics.getFilteredPosts = async function(filters = {}, userId, userRole) {
  let query = {};
  
  // Apply role-based filtering
  if (userRole === 'Editor') {
    query.authorId = userId;
  }
  // Admin and Viewer can see all posts
  
  // Apply additional filters
  if (filters.status) {
    query.status = filters.status;
  }
  
  if (filters.authorId) {
    query.authorId = filters.authorId;
  }
  
  return this.find(query)
    .populate('authorId', 'email name')
    .populate('lastEditedBy', 'email name')
    .sort({ createdAt: -1 });
};

const Post = mongoose.model('Post', postSchema);
export default Post;
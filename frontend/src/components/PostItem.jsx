import React, { useMemo, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import Can from './Can';

const PostItem = ({ post, onEdit, onDelete }) => {
  const currentUserId = useAuthStore((state) => state.user?._id);

  // Memoize ownership check
  const isOwner = useCallback(() => {
    if (!post.authorId) return false;
    const authorId = typeof post.authorId === 'object' ? post.authorId._id : post.authorId;
    return authorId === currentUserId;
  }, [post.authorId, currentUserId]);

  // Format date
  const formattedDate = useMemo(() => {
    return new Date(post.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, [post.createdAt]);

  // Get author name or email
  const authorDisplay = useMemo(() => {
    if (typeof post.authorId === 'object') {
      return post.authorId?.name || post.authorId?.email || 'Unknown';
    }
    return 'Unknown';
  }, [post.authorId]);

  // Status badge color
  const statusColor = useMemo(() => {
    switch (post.status) {
      case 'published':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-yellow-100 text-yellow-800';
      case 'archived':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  }, [post.status]);

  return (
    <div className="p-6 border rounded-lg shadow-sm bg-white hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xl font-semibold text-gray-900">{post.title}</h3>
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusColor}`}>
          {post.status}
        </span>
      </div>

      <p className="text-gray-700 mb-4 line-clamp-3">{post.content}</p>

      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {post.tags.map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded-full"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="text-sm text-gray-500 mb-4">
        <p>By: {authorDisplay}</p>
        <p>{formattedDate}</p>
        {post.lastEditedAt && (
          <p className="text-xs text-gray-400">
            Last edited: {new Date(post.lastEditedAt).toLocaleString()}
          </p>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {/* Editor can edit their own posts */}
        <Can permission="posts:update_own" checkOwner={isOwner}>
          <button
            onClick={() => onEdit(post)}
            className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
            title="Edit your post"
          >
            Edit
          </button>
        </Can>

        {/* Admins can edit any post */}
        <Can permission="posts:update">
          {!isOwner() && (
            <button
              onClick={() => onEdit(post)}
              className="px-3 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 transition-colors"
              title="Edit as Admin"
            >
              Edit (Admin)
            </button>
          )}
        </Can>

        {/* Editor can delete their own posts */}
        <Can permission="posts:delete_own" checkOwner={isOwner}>
          <button
            onClick={() => onDelete(post._id)}
            className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
            title="Delete your post"
          >
            Delete
          </button>
        </Can>

        {/* Admins can delete any post */}
        <Can permission="posts:delete">
          {!isOwner() && (
            <button
              onClick={() => onDelete(post._id)}
              className="px-3 py-1 bg-red-700 text-white text-sm rounded hover:bg-red-800 transition-colors"
              title="Delete as Admin"
            >
              Delete (Admin)
            </button>
          )}
        </Can>
      </div>
    </div>
  );
};

export default PostItem;
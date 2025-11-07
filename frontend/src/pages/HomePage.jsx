import React, { useState, useEffect, useCallback } from 'react';
import axios from '../utils/axiosConfig';
import { useAuthStore } from '../store/authStore';
import Can from '../components/Can';
import PostItem from '../components/PostItem';
import CreatePostModal from '../components/CreatePostModal';
import EditPostModal from '../components/EditPostModal';

const HomePage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    search: '',
  });

  const user = useAuthStore((state) => state.user);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      if (filters.search) params.append('search', filters.search);
      
      const { data } = await axios.get(`/api/posts?${params.toString()}`);
      
      // Handle both wrapped and unwrapped responses
      const postsArray = data.data || data;
      setPosts(Array.isArray(postsArray) ? postsArray : []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not fetch posts');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleEdit = useCallback((post) => {
    setSelectedPost(post);
    setIsEditModalOpen(true);
  }, []);

  const handleDelete = useCallback(async (postId) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await axios.delete(`/api/posts/${postId}`);
        fetchPosts();
      } catch (err) {
        alert('Failed to delete post: ' + (err.response?.data?.message || 'Unknown error'));
      }
    }
  }, [fetchPosts]);

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-xl font-semibold text-gray-700">Loading posts...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Posts</h1>
        
        <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
          {/* Search */}
          <input
            type="text"
            name="search"
            placeholder="Search posts..."
            value={filters.search}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          
          {/* Filter by status (Admin only) */}
          <Can permission="posts:update">
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </Can>
          
          {/* Create button */}
          <Can permission="posts:create">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-green-500 text-white rounded-lg shadow hover:bg-green-600 transition-colors whitespace-nowrap"
            >
              + Create Post
            </button>
          </Can>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* User info banner */}
      <div className="bg-blue-50 border border-blue-200 px-4 py-3 rounded-lg mb-6">
        <p className="text-sm text-blue-800">
          <strong>Logged in as:</strong> {user?.email} | <strong>Role:</strong>{' '}
          <span className="font-semibold">{user?.role}</span>
        </p>
      </div>

      <div className="space-y-4">
        {Array.isArray(posts) && posts.length > 0 ? (
          posts.map((post) => (
            <PostItem
              key={post._id}
              post={post}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))
        ) : (
          <div className="text-center py-12 text-gray-500">
            <p className="text-lg">No posts found.</p>
            <Can permission="posts:create">
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-4 text-blue-500 hover:text-blue-700 underline"
              >
                Create your first post
              </button>
            </Can>
          </div>
        )}
      </div>

      {/* Modals */}
      <CreatePostModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={fetchPosts}
      />

      <EditPostModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedPost(null);
        }}
        onSuccess={fetchPosts}
        post={selectedPost}
      />
    </div>
  );
};

export default HomePage;
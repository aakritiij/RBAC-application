import React from 'react';
import { Link } from 'react-router-dom';

const UnauthorizedPage = () => {
  return (
    <div className="flex flex-col items-center justify-center mt-20">
      <h1 className="text-4xl font-bold text-red-600 mb-4">Access Denied</h1>
      <p className="text-xl text-gray-700 mb-8">
        You do not have the required permissions to view this page.
      </p>
      <Link
        to="/"
        className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700"
      >
        Go Back Home
      </Link>
    </div>
  );
};

export default UnauthorizedPage;
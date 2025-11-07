import React from 'react';

const EditorPage = () => {
  return (
    <div>
      <h1 className="text-3xl font-bold">Editor Area</h1>
      <p className="mt-4">
        This page is only accessible to users with the role of{' '}
        <span className="font-semibold text-yellow-700">Editor</span> or{' '}
        <span className="font-semibold text-red-700">Admin</span>.
      </p>
      <p className="mt-2">
        You could place special editor-specific tools or content here.
      </p>
    </div>
  );
};

export default EditorPage;
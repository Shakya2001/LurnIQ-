const AdminUsers = () => {
  return (
    <div className="p-8 bg-white min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">
          User Management
        </h1>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            All Users
          </h2>

          <div className="text-center py-8">
            <p className="text-gray-600 mb-4">
              User management functionality will be implemented here.
            </p>
            <p className="text-sm text-gray-500">
              This includes managing instructors, students, and their
              permissions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;

const AdminDashboard = () => {
  return (
    <div className="p-8 bg-white min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">
          Admin Dashboard
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-blue-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-blue-800 mb-2">
              Total Users
            </h2>
            <p className="text-3xl font-bold text-blue-600">0</p>
            <p className="text-sm text-gray-600">Instructors & Students</p>
          </div>

          <div className="bg-green-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-green-800 mb-2">
              Total Courses
            </h2>
            <p className="text-3xl font-bold text-green-600">0</p>
            <p className="text-sm text-gray-600">All Platform Courses</p>
          </div>

          <div className="bg-purple-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-purple-800 mb-2">
              Total Instructors
            </h2>
            <p className="text-3xl font-bold text-purple-600">0</p>
            <p className="text-sm text-gray-600">Active Instructors</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            System Management
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border rounded-lg p-4 hover:bg-gray-50">
              <h3 className="font-semibold text-gray-700 mb-2">
                User Management
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Manage all users, instructors, and students
              </p>
              <button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded">
                Manage Users
              </button>
            </div>

            <div className="border rounded-lg p-4 hover:bg-gray-50">
              <h3 className="font-semibold text-gray-700 mb-2">
                Course Management
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Oversee all courses and content
              </p>
              <button className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded">
                Manage Courses
              </button>
            </div>

            <div className="border rounded-lg p-4 hover:bg-gray-50">
              <h3 className="font-semibold text-gray-700 mb-2">
                Reports & Analytics
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                View system reports and analytics
              </p>
              <button className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded">
                View Reports
              </button>
            </div>

            <div className="border rounded-lg p-4 hover:bg-gray-50">
              <h3 className="font-semibold text-gray-700 mb-2">
                System Settings
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Configure system settings
              </p>
              <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded">
                Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

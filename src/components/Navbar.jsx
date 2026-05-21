import { Link, useLocation } from 'react-router-dom'

export default function Navbar() {
  const location = useLocation()

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path + '/')

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/buckets" className="flex items-center gap-2 font-bold text-gray-900 text-lg">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
          </svg>
          S3 Drive
        </Link>

        <div className="flex items-center gap-1">
          <Link
            to="/buckets"
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive('/buckets')
                ? 'bg-orange-50 text-orange-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Buckets
          </Link>
          <Link
            to="/settings"
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive('/settings')
                ? 'bg-orange-50 text-orange-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            ⚙ Paramètres
          </Link>
        </div>
      </div>
    </nav>
  )
}

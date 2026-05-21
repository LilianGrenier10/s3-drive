import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { hasCredentials } from '../utils/s3Client'
import { listBuckets } from '../utils/api'

function formatDate(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export default function BucketListPage() {
  const navigate = useNavigate()
  const [buckets, setBuckets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!hasCredentials()) {
      navigate('/settings')
      return
    }
    loadBuckets()
  }, [])

  async function loadBuckets() {
    setLoading(true)
    setError(null)
    try {
      const buckets = await listBuckets()
      setBuckets(buckets)
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des buckets')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">Chargement des buckets…</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Buckets S3</h1>
          <p className="text-gray-500 text-sm mt-1">
            {buckets.length} bucket{buckets.length !== 1 ? 's' : ''} accessible{buckets.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={loadBuckets}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualiser
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <strong>Erreur :</strong> {error}
          <button onClick={() => navigate('/settings')} className="ml-2 underline">
            Vérifier les paramètres
          </button>
        </div>
      )}

      {!error && buckets.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
          <p className="font-medium">Aucun bucket trouvé</p>
          <p className="text-sm mt-1">Ce compte AWS ne possède pas de bucket S3.</p>
        </div>
      )}

      <div className="grid gap-3">
        {buckets.map((bucket) => (
          <button
            key={bucket.Name}
            onClick={() => navigate(`/buckets/${bucket.Name}`)}
            className="w-full text-left bg-white rounded-xl border border-gray-200 hover:border-orange-300 hover:shadow-md p-4 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-orange-100 transition-colors">
                <svg className="w-5 h-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{bucket.Name}</p>
                <p className="text-xs text-gray-400 mt-0.5">Créé le {formatDate(bucket.CreationDate)}</p>
              </div>
              <svg className="w-5 h-5 text-gray-300 group-hover:text-orange-400 transition-colors flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

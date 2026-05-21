import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCredentials, saveCredentials, clearCredentials } from '../utils/s3Client'

const REGIONS = [
  'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2',
  'eu-west-1', 'eu-west-2', 'eu-west-3', 'eu-central-1', 'eu-north-1',
  'eu-south-1', 'ap-southeast-1', 'ap-southeast-2', 'ap-northeast-1',
  'ap-northeast-2', 'ap-south-1', 'sa-east-1', 'ca-central-1',
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    accessKeyId: '',
    secretAccessKey: '',
    region: 'eu-west-3',
  })
  const [saved, setSaved] = useState(false)
  const [showSecret, setShowSecret] = useState(false)

  useEffect(() => {
    const creds = getCredentials()
    if (creds) {
      setForm({
        accessKeyId: creds.accessKeyId || '',
        secretAccessKey: creds.secretAccessKey || '',
        region: creds.region || 'eu-west-3',
      })
    }
  }, [])

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setSaved(false)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!form.accessKeyId.trim() || !form.secretAccessKey.trim()) return
    saveCredentials(form)
    setSaved(true)
    setTimeout(() => navigate('/buckets'), 1000)
  }

  const handleClear = () => {
    clearCredentials()
    setForm({ accessKeyId: '', secretAccessKey: '', region: 'eu-west-3' })
    setSaved(false)
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Paramètres AWS</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Configurez vos credentials AWS. Ils sont stockés uniquement dans votre navigateur (localStorage).
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSave} className="space-y-5">
          {/* Access Key ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Access Key ID <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="accessKeyId"
              value={form.accessKeyId}
              onChange={handleChange}
              placeholder="AKIAIOSFODNN7EXAMPLE"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent font-mono"
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {/* Secret Access Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Secret Access Key <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                name="secretAccessKey"
                value={form.secretAccessKey}
                onChange={handleChange}
                placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent font-mono"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                {showSecret ? 'Masquer' : 'Voir'}
              </button>
            </div>
          </div>

          {/* Region */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Région AWS
            </label>
            <select
              name="region"
              value={form.region}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={!form.accessKeyId.trim() || !form.secretAccessKey.trim()}
              className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm"
            >
              {saved ? '✓ Enregistré !' : 'Enregistrer'}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
            >
              Effacer
            </button>
          </div>
        </form>
      </div>

      <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
        <strong>Note CORS :</strong> Pour que l'upload fonctionne depuis le navigateur, configurez la politique CORS de votre bucket S3 pour autoriser les requêtes depuis <code className="bg-amber-100 px-1 rounded">http://localhost:5173</code>.
      </div>
    </div>
  )
}

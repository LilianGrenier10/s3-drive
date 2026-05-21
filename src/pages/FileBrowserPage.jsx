import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { hasCredentials } from '../utils/s3Client'
import { listObjects, uploadFile, deleteObject, getDownloadUrl } from '../utils/api'

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'])

function isImage(name) {
  return IMAGE_EXTS.has(name.split('.').pop()?.toLowerCase())
}

function formatSize(bytes) {
  if (bytes === 0) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
}

function formatDate(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function getFileIcon(key) {
  const ext = key.split('.').pop()?.toLowerCase()
  const icons = {
    pdf: '📄', doc: '📝', docx: '📝', txt: '📃',
    png: '🖼', jpg: '🖼', jpeg: '🖼', gif: '🖼', webp: '🖼', svg: '🖼',
    mp4: '🎬', mov: '🎬', avi: '🎬', mkv: '🎬',
    mp3: '🎵', wav: '🎵', flac: '🎵',
    zip: '🗜', tar: '🗜', gz: '🗜', rar: '🗜',
    js: '⚙️', ts: '⚙️', jsx: '⚙️', tsx: '⚙️', py: '🐍', json: '📋',
    html: '🌐', css: '🎨', csv: '📊', xlsx: '📊', xls: '📊',
  }
  return icons[ext] || '📁'
}

export default function FileBrowserPage() {
  const { bucketName } = useParams()
  const navigate = useNavigate()

  const [objects, setObjects] = useState([])
  const [prefix, setPrefix] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [notification, setNotification] = useState(null)
  const [preview, setPreview] = useState(null)       // { obj, url }
  const [previewLoading, setPreviewLoading] = useState(false)
  const fileInputRef = useRef(null)

  // Images uniquement dans la liste courante
  const imageFiles = objects.filter((o) => !o.isFolder && isImage(o.name))

  useEffect(() => {
    if (!hasCredentials()) {
      navigate('/settings')
      return
    }
    loadObjects(prefix)
  }, [bucketName, prefix])

  function showNotif(msg, type = 'success') {
    setNotification({ msg, type })
    setTimeout(() => setNotification(null), 3000)
  }

  async function loadObjects(currentPrefix = '') {
    setLoading(true)
    setError(null)
    try {
      const data = await listObjects(bucketName, currentPrefix)

      const folders = data.folders.map((cp) => ({
        key: cp.Prefix,
        isFolder: true,
        name: cp.Prefix.slice(currentPrefix.length).replace('/', ''),
      }))

      const files = data.files
        .filter((obj) => obj.Key !== currentPrefix)
        .map((obj) => ({
          key: obj.Key,
          isFolder: false,
          name: obj.Key.slice(currentPrefix.length),
          size: obj.Size,
          lastModified: obj.LastModified,
        }))

      setObjects([...folders, ...files])
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des fichiers')
    } finally {
      setLoading(false)
    }
  }

  async function handleUpload(e) {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)
    setUploadProgress(`0 / ${files.length}`)
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        setUploadProgress(`${i + 1} / ${files.length} — ${file.name}`)
        await uploadFile(bucketName, prefix + file.name, file)
      }
      showNotif(`${files.length} fichier(s) uploadé(s) avec succès`)
      await loadObjects(prefix)
    } catch (err) {
      showNotif('Erreur upload : ' + (err.message || 'inconnue'), 'error')
    } finally {
      setUploading(false)
      setUploadProgress(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleDownload(obj) {
    try {
      const url = await getDownloadUrl(bucketName, obj.key)
      const a = document.createElement('a')
      a.href = url
      a.download = obj.name
      a.target = '_blank'
      a.click()
    } catch (err) {
      showNotif('Erreur téléchargement : ' + (err.message || 'inconnue'), 'error')
    }
  }

  async function handleDelete(obj) {
    try {
      await deleteObject(bucketName, obj.key)
      showNotif(`"${obj.name}" supprimé`)
      setDeleteConfirm(null)
      await loadObjects(prefix)
    } catch (err) {
      showNotif('Erreur suppression : ' + (err.message || 'inconnue'), 'error')
    }
  }

  // Ouvre la prévisualisation d'une image
  async function openPreview(obj) {
    setPreviewLoading(true)
    setPreview({ obj, url: null })
    try {
      const url = await getDownloadUrl(bucketName, obj.key)
      setPreview({ obj, url })
    } catch (err) {
      showNotif('Erreur prévisualisation : ' + (err.message || 'inconnue'), 'error')
      setPreview(null)
    } finally {
      setPreviewLoading(false)
    }
  }

  function closePreview() { setPreview(null) }

  function previewNext() {
    if (!preview) return
    const idx = imageFiles.findIndex((o) => o.key === preview.obj.key)
    if (idx < imageFiles.length - 1) openPreview(imageFiles[idx + 1])
  }

  function previewPrev() {
    if (!preview) return
    const idx = imageFiles.findIndex((o) => o.key === preview.obj.key)
    if (idx > 0) openPreview(imageFiles[idx - 1])
  }

  // Raccourcis clavier pour la modale
  useEffect(() => {
    if (!preview) return
    const handler = (e) => {
      if (e.key === 'Escape') closePreview()
      if (e.key === 'ArrowRight') previewNext()
      if (e.key === 'ArrowLeft') previewPrev()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [preview, imageFiles])

  function navigateFolder(folderKey) {
    setPrefix(folderKey)
  }

  function navigateUp() {
    if (!prefix) return
    const parts = prefix.slice(0, -1).split('/')
    parts.pop()
    setPrefix(parts.length > 0 ? parts.join('/') + '/' : '')
  }

  // Breadcrumb parts
  const breadcrumbs = [{ label: bucketName, prefix: '' }]
  if (prefix) {
    const parts = prefix.slice(0, -1).split('/')
    let acc = ''
    parts.forEach((part) => {
      acc += part + '/'
      breadcrumbs.push({ label: part, prefix: acc })
    })
  }

  return (
    <div>
      {/* Notification toast */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all ${
            notification.type === 'error'
              ? 'bg-red-50 text-red-800 border border-red-200'
              : 'bg-green-50 text-green-800 border border-green-200'
          }`}
        >
          {notification.type === 'error' ? '✗ ' : '✓ '}{notification.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <button
          onClick={() => navigate('/buckets')}
          className="text-gray-400 hover:text-gray-700 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <nav className="flex items-center gap-1 text-sm flex-wrap">
          {breadcrumbs.map((bc, idx) => (
            <span key={bc.prefix} className="flex items-center gap-1">
              {idx > 0 && <span className="text-gray-300">/</span>}
              <button
                onClick={() => setPrefix(bc.prefix)}
                className={`hover:text-orange-600 transition-colors ${
                  idx === breadcrumbs.length - 1
                    ? 'font-semibold text-gray-900'
                    : 'text-gray-500'
                }`}
              >
                {bc.label}
              </button>
            </span>
          ))}
        </nav>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-5 mt-4 gap-3">
        <p className="text-sm text-gray-500">
          {objects.length} élément{objects.length !== 1 ? 's' : ''}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadObjects(prefix)}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            title="Actualiser"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <label className="cursor-pointer">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
            <span
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                uploading
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-orange-500 hover:bg-orange-600 text-white cursor-pointer'
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              {uploading ? uploadProgress || 'Upload…' : 'Uploader'}
            </span>
          </label>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <strong>Erreur :</strong> {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-7 h-7 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : objects.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <p className="font-medium">Ce dossier est vide</p>
          <p className="text-sm mt-1">Uploadez des fichiers pour commencer.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          {/* Table header */}
          <div className="grid grid-cols-12 gap-4 px-4 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <div className="col-span-5">Nom</div>
            <div className="col-span-2">Type</div>
            <div className="col-span-2">Taille</div>
            <div className="col-span-2">Modifié</div>
            <div className="col-span-1"></div>
          </div>

          {/* Rows */}
          {prefix && (
            <button
              onClick={navigateUp}
              className="w-full grid grid-cols-12 gap-4 px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 text-sm text-gray-500"
            >
              <div className="col-span-5 flex items-center gap-2">
                <span className="text-base">📂</span>
                <span className="font-medium">..</span>
              </div>
              <div className="col-span-7 text-gray-300 italic text-xs self-center">Dossier parent</div>
            </button>
          )}

          {objects.map((obj, idx) => (
            <div
              key={obj.key}
              className={`grid grid-cols-12 gap-4 px-4 py-3 text-sm hover:bg-gray-50 transition-colors ${
                idx < objects.length - 1 ? 'border-b border-gray-50' : ''
              } group`}
            >
              {/* Name */}
              <div className="col-span-5 flex items-center gap-2 min-w-0">
                <span className="text-base flex-shrink-0">{obj.isFolder ? '📁' : getFileIcon(obj.name)}</span>
                {obj.isFolder ? (
                  <button
                    onClick={() => navigateFolder(obj.key)}
                    className="font-medium text-gray-900 hover:text-orange-600 truncate transition-colors"
                  >
                    {obj.name}/
                  </button>
                ) : isImage(obj.name) ? (
                  <button
                    onClick={() => openPreview(obj)}
                    className="text-gray-800 hover:text-orange-600 truncate transition-colors text-left"
                    title="Prévisualiser"
                  >
                    {obj.name}
                  </button>
                ) : (
                  <span className="text-gray-800 truncate">{obj.name}</span>
                )}
              </div>

              {/* Type */}
              <div className="col-span-2 text-gray-400 self-center truncate">
                {obj.isFolder ? 'Dossier' : (obj.name.split('.').pop()?.toUpperCase() || '—')}
              </div>

              {/* Size */}
              <div className="col-span-2 text-gray-400 self-center">
                {obj.isFolder ? '—' : formatSize(obj.size)}
              </div>

              {/* Date */}
              <div className="col-span-2 text-gray-400 self-center text-xs">
                {obj.isFolder ? '—' : formatDate(obj.lastModified)}
              </div>

              {/* Actions */}
              <div className="col-span-1 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!obj.isFolder && (
                  <>
                    {isImage(obj.name) && (
                      <button
                        onClick={() => openPreview(obj)}
                        className="p-1.5 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded transition-colors"
                        title="Prévisualiser"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                    )}
                    <button
                      onClick={() => handleDownload(obj)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Télécharger"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(obj)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Supprimer"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image preview modal */}
      {preview && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4"
          onClick={closePreview}
        >
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-3 bg-gradient-to-b from-black/60 to-transparent z-10">
            <div className="text-white">
              <p className="font-medium text-sm truncate max-w-xs">{preview.obj.name}</p>
              {imageFiles.length > 1 && (
                <p className="text-white/50 text-xs mt-0.5">
                  {imageFiles.findIndex((o) => o.key === preview.obj.key) + 1} / {imageFiles.length}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); handleDownload(preview.obj) }}
                className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Télécharger"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
              <button
                onClick={closePreview}
                className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Fermer (Échap)"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Prev button */}
          {imageFiles.findIndex((o) => o.key === preview.obj.key) > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); previewPrev() }}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10"
              title="Précédent (←)"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Image */}
          <div className="flex items-center justify-center w-full h-full" onClick={(e) => e.stopPropagation()}>
            {previewLoading || !preview.url ? (
              <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <img
                src={preview.url}
                alt={preview.obj.name}
                className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
              />
            )}
          </div>

          {/* Next button */}
          {imageFiles.findIndex((o) => o.key === preview.obj.key) < imageFiles.length - 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); previewNext() }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10"
              title="Suivant (→)"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Thumbnails strip */}
          {imageFiles.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10" onClick={(e) => e.stopPropagation()}>
              {imageFiles.map((img) => (
                <button
                  key={img.key}
                  onClick={() => openPreview(img)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    img.key === preview.obj.key ? 'bg-white' : 'bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirmer la suppression</h3>
            <p className="text-sm text-gray-600 mb-4">
              Voulez-vous vraiment supprimer <strong className="break-all">"{deleteConfirm.name}"</strong> ? Cette action est irréversible.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors font-medium"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

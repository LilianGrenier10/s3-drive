import { getCredentials } from './s3Client'

// En dev, le backend tourne sur :3001. En production, Express sert tout sur le même port.
const BASE_URL = import.meta.env.DEV ? 'http://localhost:3001/api' : '/api'

function authHeaders() {
  const creds = getCredentials()
  if (!creds) throw new Error('Credentials non configurés')
  return {
    'x-aws-access-key-id': creds.accessKeyId,
    'x-aws-secret-access-key': creds.secretAccessKey,
    'x-aws-region': creds.region || 'eu-west-3',
  }
}

export async function listBuckets() {
  const res = await fetch(`${BASE_URL}/buckets`, { headers: authHeaders() })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erreur serveur')
  return data
}

export async function listObjects(bucket, prefix = '') {
  const params = new URLSearchParams({ prefix, delimiter: '/' })
  const res = await fetch(`${BASE_URL}/buckets/${encodeURIComponent(bucket)}/objects?${params}`, {
    headers: authHeaders(),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erreur serveur')
  return data
}

export async function getDownloadUrl(bucket, key) {
  const params = new URLSearchParams({ key })
  const res = await fetch(`${BASE_URL}/buckets/${encodeURIComponent(bucket)}/download?${params}`, {
    headers: authHeaders(),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erreur serveur')
  return data.url
}

export async function uploadFile(bucket, key, file, onProgress) {
  const formData = new FormData()
  formData.append('file', file)
  const params = new URLSearchParams({ key })
  const res = await fetch(`${BASE_URL}/buckets/${encodeURIComponent(bucket)}/upload?${params}`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erreur serveur')
  return data
}

export async function deleteObject(bucket, key) {
  const params = new URLSearchParams({ key })
  const res = await fetch(`${BASE_URL}/buckets/${encodeURIComponent(bucket)}/objects?${params}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Erreur serveur')
  return data
}

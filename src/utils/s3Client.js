import { S3Client } from '@aws-sdk/client-s3'

const STORAGE_KEY = 's3drive_credentials'

export function getCredentials() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveCredentials(creds) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(creds))
}

export function clearCredentials() {
  localStorage.removeItem(STORAGE_KEY)
}

export function createS3Client() {
  const creds = getCredentials()
  if (!creds) return null

  return new S3Client({
    region: creds.region || 'us-east-1',
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
    },
  })
}

export function hasCredentials() {
  const creds = getCredentials()
  return !!(creds && creds.accessKeyId && creds.secretAccessKey)
}

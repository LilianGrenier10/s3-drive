import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { existsSync } from 'fs'
import {
  S3Client,
  ListBucketsCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const upload = multer({ storage: multer.memoryStorage() })
const isProd = existsSync(join(__dirname, 'dist'))

// En dev : CORS pour Vite. En prod : inutile (même serveur).
if (!isProd) {
  app.use(cors({ origin: 'http://localhost:5173' }))
}
app.use(express.json())

// Crée un client S3 à partir des headers envoyés par le frontend
function getClient(req) {
  const accessKeyId = req.headers['x-aws-access-key-id']
  const secretAccessKey = req.headers['x-aws-secret-access-key']
  const region = req.headers['x-aws-region'] || 'eu-west-3'

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('Credentials manquants')
  }

  return new S3Client({
    region,
    credentials: { accessKeyId, secretAccessKey },
  })
}

// GET /api/buckets — liste tous les buckets
app.get('/api/buckets', async (req, res) => {
  try {
    const client = getClient(req)
    const data = await client.send(new ListBucketsCommand({}))
    res.json(data.Buckets || [])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/buckets/:bucket/objects — liste les objets d'un bucket
app.get('/api/buckets/:bucket/objects', async (req, res) => {
  try {
    const client = getClient(req)
    const { bucket } = req.params
    const { prefix = '', delimiter = '/' } = req.query

    const data = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        Delimiter: delimiter,
      })
    )

    res.json({
      folders: data.CommonPrefixes || [],
      files: data.Contents || [],
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/buckets/:bucket/download — URL présignée pour télécharger
app.get('/api/buckets/:bucket/download', async (req, res) => {
  try {
    const client = getClient(req)
    const { bucket } = req.params
    const { key } = req.query

    const url = await getSignedUrl(
      client,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn: 300 }
    )
    res.json({ url })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/buckets/:bucket/upload — upload un fichier
app.post('/api/buckets/:bucket/upload', upload.single('file'), async (req, res) => {
  try {
    const client = getClient(req)
    const { bucket } = req.params
    const { key } = req.query
    const file = req.file

    if (!file) return res.status(400).json({ error: 'Aucun fichier reçu' })

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype || 'application/octet-stream',
      })
    )
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/buckets/:bucket/objects — supprime un objet
app.delete('/api/buckets/:bucket/objects', async (req, res) => {
  try {
    const client = getClient(req)
    const { bucket } = req.params
    const { key } = req.query

    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// En production : sert le build React (dist/)
if (isProd) {
  const distPath = join(__dirname, 'dist')
  app.use(express.static(distPath))
  // React Router : renvoie index.html pour toutes les routes non-API
  app.get(/(.*)/, (req, res) => {
    res.sendFile(join(distPath, 'index.html'))
  })
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Serveur S3 Drive démarré sur http://0.0.0.0:${PORT}`)
  if (isProd) console.log(`   Mode production — front React servi depuis dist/`)
})

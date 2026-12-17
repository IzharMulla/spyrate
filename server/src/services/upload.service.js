import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasCloudinaryConfig() {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

async function uploadToCloudinary(file) {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'spyrate-evidence';
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${env.cloudinaryApiSecret}`;
  const signature = crypto
    .createHash('sha1')
    .update(signaturePayload)
    .digest('hex');

  const form = new FormData();
  form.append(
    'file',
    new Blob([file.buffer], { type: file.mimetype }),
    file.originalname || 'evidence.png'
  );
  form.append('api_key', env.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
    { method: 'POST', body: form }
  );

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed (${response.status})`);
  }

  const data = await response.json();
  return data.secure_url;
}

async function saveLocally(file) {
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || 'png';
  const filename = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, filename), file.buffer);
  return `/uploads/${filename}`;
}

export async function uploadEvidenceFiles(files = []) {
  if (!files || files.length === 0) return [];

  const useCloud = hasCloudinaryConfig();
  return Promise.all(
    files.map((file) => (useCloud ? uploadToCloudinary(file) : saveLocally(file)))
  );
}

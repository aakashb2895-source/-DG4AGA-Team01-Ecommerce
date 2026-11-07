import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'src', 'data', 'plants.json');
const IMAGE_DIR = path.join(ROOT, 'images');
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'plant-images';
const MODEL = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.5-flare';
const QUALITY = process.env.OPENAI_IMAGE_QUALITY || 'low';

for (const [name, value] of Object.entries({ SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY })) {
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const plants = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (!entry.name.startsWith('.')) files.push(full);
  }
  return files;
}

function contentType(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.jfif' || ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

function slug(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateImage(plant) {
  const prompt = [
    `Create one photorealistic botanical product photograph of ${plant.name}.`,
    'Use the scientific name in parentheses to identify the exact species or cultivar.',
    'Show one healthy, mature specimen with botanically plausible leaves, stems, flowers, fruit, and growth habit for this species.',
    'Single plant only, centred, fully visible, square composition, clean soft warm-neutral studio background, natural diffused daylight, realistic fine botanical detail.',
    'No people, no hands, no labels, no text, no watermark, no collage, no extra plants, no decorative typography.',
  ].join(' ');

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        n: 1,
        size: '1024x1024',
        quality: QUALITY,
        output_format: 'webp',
      }),
    });

    if (response.ok) {
      const result = await response.json();
      const encoded = result?.data?.[0]?.b64_json;
      if (!encoded) throw new Error(`Image API returned no image data for ${plant.name}`);
      return Buffer.from(encoded, 'base64');
    }

    const errorText = await response.text();
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 5) {
      throw new Error(`Image API failed for ${plant.name} (${response.status}): ${errorText.slice(0, 700)}`);
    }
    const waitMs = Math.min(60_000, 5_000 * (2 ** (attempt - 1)));
    console.warn(`Temporary image API error for ${plant.name}; retrying in ${waitMs / 1000}s.`);
    await delay(waitMs);
  }
  throw new Error(`Could not generate image for ${plant.name}`);
}

const { data: bucketInfo, error: bucketError } = await supabase.storage.getBucket(BUCKET);
if (bucketError && !/not found|does not exist/i.test(bucketError.message)) {
  throw new Error(`Could not check Storage bucket '${BUCKET}': ${bucketError.message}`);
}
if (!bucketInfo) {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: '10MB' });
  if (error && !/already exists/i.test(error.message)) {
    throw new Error(`Could not create Storage bucket '${BUCKET}': ${error.message}`);
  }
}

const localFiles = await walk(IMAGE_DIR);
const localByName = new Map();
for (const file of localFiles.sort()) {
  const base = path.basename(file, path.extname(file)).trim().toLowerCase();
  if (!localByName.has(base)) localByName.set(base, file);
}

const { data: products, error: productsError } = await supabase
  .from('products')
  .select('id,name,image_url');
if (productsError) throw new Error(`Could not read Supabase products: ${productsError.message}`);

const productByName = new Map((products || []).map((product) => [product.name.trim().toLowerCase(), product]));
let uploadedLocal = 0;
let generated = 0;
let keptExisting = 0;
let skipped = 0;
const missingInDatabase = [];

for (let index = 0; index < plants.length; index += 1) {
  const plant = plants[index];
  const product = productByName.get(plant.name.trim().toLowerCase());
  if (!product) {
    missingInDatabase.push(plant.name);
    console.warn(`[${index + 1}/${plants.length}] No matching Supabase product: ${plant.name}`);
    continue;
  }

  const fileKey = plant.name.trim().toLowerCase();
  const localFile = localByName.get(fileKey);
  const objectPath = `plants/${slug(plant.name)}.${localFile ? path.extname(localFile).slice(1).replace('jfif', 'jpg') : 'webp'}`;
  const alreadyManaged = typeof product.image_url === 'string' && product.image_url.includes(`/storage/v1/object/public/${BUCKET}/plants/`);

  if (alreadyManaged && !localFile) {
    skipped += 1;
    console.log(`[${index + 1}/${plants.length}] Already has a managed image: ${plant.name}`);
    continue;
  }

  const isGenericFallback = typeof product.image_url === 'string' && /WhatsApp%20Image|WhatsApp Image/i.test(product.image_url);
  if (!localFile && product.image_url && !alreadyManaged && !isGenericFallback) {
    keptExisting += 1;
    console.log(`[${index + 1}/${plants.length}] Keeping existing image URL: ${plant.name}`);
    continue;
  }

  let bytes;
  let mimeType;
  if (localFile) {
    bytes = await fs.readFile(localFile);
    mimeType = contentType(localFile);
  } else {
    console.log(`[${index + 1}/${plants.length}] Generating AI image: ${plant.name}`);
    bytes = await generateImage(plant);
    mimeType = 'image/webp';
  }

  const finalObjectPath = `plants/${slug(plant.name)}.${mimeType === 'image/webp' ? 'webp' : path.extname(localFile).slice(1).replace('jfif', 'jpg')}`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(finalObjectPath, bytes, { contentType: mimeType, upsert: true, cacheControl: '31536000' });
  if (uploadError) throw new Error(`Upload failed for ${plant.name}: ${uploadError.message}`);

  const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(finalObjectPath);
  const { error: updateError } = await supabase
    .from('products')
    .update({ image_url: publicData.publicUrl })
    .eq('id', product.id);
  if (updateError) throw new Error(`Could not update image_url for ${plant.name}: ${updateError.message}`);

  if (localFile) uploadedLocal += 1;
  else generated += 1;
  console.log(`[${index + 1}/${plants.length}] Saved image URL: ${plant.name}`);
  await delay(800);
}

console.log('\nImage task summary');
console.log(`Plants in dataset: ${plants.length}`);
console.log(`Existing local photos uploaded: ${uploadedLocal}`);
console.log(`AI images generated and uploaded: ${generated}`);
console.log(`Existing external image URLs kept: ${keptExisting}`);
console.log(`Previously managed images skipped: ${skipped}`);
console.log(`Plants missing in Supabase: ${missingInDatabase.length}`);
if (missingInDatabase.length) {
  console.log(missingInDatabase.map((name) => `- ${name}`).join('\n'));
  process.exitCode = 1;
}

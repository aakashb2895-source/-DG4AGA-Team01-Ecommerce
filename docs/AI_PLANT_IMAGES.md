Automatically generate and upload plant images
This repository includes a manually triggered GitHub Actions workflow that:
Reads the 209 plant records from `src/data/plants.json`.
Uploads matching photographs already in `images/` to Supabase Storage.
Generates a square AI botanical product image for plants without a matching local photo.
Uploads the image to the public `plant-images` Storage bucket.
Writes the resulting public URL to the matching `public.products.image_url` row.
Before running
The Supabase project must contain the 209 matching products in `public.products`.
The Storage bucket will be created as public if it does not already exist.
The OpenAI API account must have image-generation access and available paid API billing. Image generation is usage-billed; 180 missing plants may create a noticeable charge. Review current pricing before running.
AI-generated botanical images are illustrative and may not reproduce every botanical feature exactly. Review important species images before using them as factual identification references.
Add GitHub Actions secrets
In the GitHub repository, open Settings → Secrets and variables → Actions → New repository secret. Add:
`OPENAI_API_KEY`: an API key for image generation.
`SUPABASE_URL`: the project URL, e.g. `https://YOUR-PROJECT.supabase.co`.
`SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key for this project.
Never commit these values to the repository, put the service-role key in a `NEXT_PUBLIC_` variable, or expose it in browser code. The service-role key bypasses Row Level Security and must only be used by this server-side GitHub Action.
Run the workflow
Open the repository's Actions tab.
Select Generate and upload plant images.
Select Run workflow and confirm.
Open the workflow run and inspect its logs.
The script is resumable: it skips images already stored under `plant-images/plants/`, preserves other existing non-empty image URLs, and uses the local project photos where their filenames match a plant name.
Website behaviour
The existing `src/app/products/page.tsx` already reads `image_url` from `public.products` and renders it in each product card. Once the workflow updates those URLs, the existing Vercel deployment should display the images without needing the service-role key or an image-generation API key in Vercel.

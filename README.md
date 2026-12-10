PlantWISE — Plant E-commerce Platform
Aston University | DG4AGA Aston Global Advantage | Team 01 | 2026/27

Live application · GitHub repository
Overview
PlantWISE is an educational e-commerce prototype designed to help customers discover plants suited to their living environment, budget and care experience. It combines a conventional online shop with AI-assisted discovery, personalised plant matching, plant-care tools and an administrator dashboard.

The catalogue source contains 209 plant records across seven categories: Indoor Plants, Outdoor Plants, Vegetable Plants, Herbs, Trees and Shrubs, Succulents and Cacti, and Air Plants. The hosted catalogue can change through administrator operations. All purchases are simulated in GBP; no real payment processing or fulfilment is provided.
Features
Customer experience	Administration
Catalogue, keyword search, filters and product details	Role-protected dashboard
Registration, sign-in, password recovery and account settings	Product creation, editing and reversible deactivation
Wishlist, comparison, basket and simulated checkout	Category management and stock monitoring
Delivery addresses and order history	Order status management and cancellation
Product ratings and review display	Read-only customer and purchase history
AI search, chatbot and Plant Match questionnaire	Store analytics, AI usage analytics and demand forecasting
Personal plant collection, care logs, reminders and journal	Low-stock alerts for active products with 1–5 units; out-of-stock at zero


Technology stack
- Frontend and application server: Next.js 16, React 19, TypeScript and JavaScript, CSS, Lucide React.
- Database and authentication: Supabase PostgreSQL, Auth, Storage, Row Level Security (RLS) and database functions.
- AI: Google Gemini via @google/genai; browser-side semantic retrieval using Hugging Face Transformers.js and Xenova/all-MiniLM-L6-v2.
- Hosting and integration: Vercel, GitHub and GitHub Actions.
- Project coordination: Microsoft Planner, pull requests and team reviews.
Getting started
1. Prerequisites
Install Git, Node.js 22 LTS (the version used by CI), and npm. Obtain authorised access to a Supabase project. A Gemini API key is needed for Gemini-dependent features, but not for basic shopping or browser-side semantic search.
2. Clone and install
git clone https://github.com/aakashb2895-source/-DG4AGA-Team01-Ecommerce.git
cd ./-DG4AGA-Team01-Ecommerce
npm ci
The repository is private; use an authorised GitHub account.
3. Configure environment variables
Copy .env.example to .env.local:
cp .env.example .env.local
On Windows PowerShell, use Copy-Item .env.example .env.local.

Populate the following values with your own authorised configuration:
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-PUBLIC-PUBLISHABLE-OR-ANON-KEY
GEMINI_API_KEY=YOUR-SERVER-SIDE-GEMINI-KEY
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_DISABLED=false
Variable	Purpose
NEXT_PUBLIC_SUPABASE_URL	Required Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY	Required public publishable/anon key; retain this exact variable name
GEMINI_API_KEY	Server-side Gemini access; optional for core shopping
GEMINI_MODEL	Model override; also used for optional forecasting explanations
GEMINI_DISABLED	Set to true to disable supported Gemini integrations


Never commit .env.local, passwords, private API keys or service-role keys. Do not prefix secret keys with NEXT_PUBLIC_. Select a Gemini model available to your API account if the configured model is unavailable.
4. Database setup and reproducibility
For the existing assessment deployment, use the team's authorised Supabase configuration. For an independent installation, use a separate development project rather than modifying the assessment database.
1. Run supabase/schema.sql once in a new Supabase project's SQL Editor to establish the starter foundation.
2. Apply the 22 SQL files in supabase/migrations/ in ascending filename order. These cover profiles, wishlists, addresses, plant collections, storage, checkout, administrator permissions, analytics and forecasting.
3. Restore the team's catalogue and any additional hosted schema/data from an authorised, sanitised database backup or export. The starter SQL contains only two demonstration products; src/data/plants.json contains the 209 plant records but is not a complete database seed. In particular, the application reads product_reviews, whose creation is not included in the inspected migration files. A clean database built from the repository alone has not been verified as a complete reproduction.
4. Check RLS, storage policies, database functions and catalogue data before exposing the instance. Do not run the starter SQL or replay migrations against an existing production database without reviewing their effects.
5. In Supabase Auth URL Configuration, set the appropriate site URL and allow the application's /auth/callback redirect for local and deployed environments, including the required callback query parameters.
5. Run locally
npm run dev
Open http://localhost:3000. The development and build scripts automatically generate the image manifest.
npm run lint
npm run build
npm start
npm start serves the production build after npm run build succeeds. The first semantic-search request may take longer because the browser downloads the embedding model.
Assessment access and demonstration
Public catalogue browsing is available without signing in. Register a fictional customer account to demonstrate authenticated workflows. Administrator access requires a separately authorised account with the admin role assigned by the database owner; customer self-promotion is not supported.

For the assessment, the team should provide working customer and administrator test credentials through the approved private submission channel, not this README. No passwords are published here. Use fictional addresses and orders, and avoid modifying genuine customer records.

Suggested demonstration: browse and filter products, compare plants, try AI search and Plant Match, complete a simulated order, inspect order history, then sign in as an administrator to demonstrate catalogue editing, stock monitoring, order management and analytics.
Architecture and repository structure
The Next.js interface uses Supabase for persistent data and authentication. Protected server routes and database functions enforce permissions and business rules. Gemini requests run on the server; semantic retrieval runs in the browser using catalogue data.
src/app/                 Pages and API routes
src/lib/                 Shared application and AI logic
src/data/plants.json     Catalogue source records
public/                  Static assets
supabase/schema.sql      Starter database foundation
supabase/migrations/     Incremental database changes
scripts/                 Image utilities and forecast evaluation
docs/                    Supporting documentation
Evidence/                Selected testing and evaluation records
.github/workflows/       CI and image-generation workflows
Security and inventory integrity
- Supabase Auth and RLS restrict access to customer-owned records and administrator operations.
- Checkout validates quantities, prices, stock and address ownership on the server/database rather than trusting browser totals.
- The place_order database function uses transaction-level locking, server-side price recalculation and request identifiers to prevent duplicate orders and reduce overselling risk.
- Order status transitions are controlled; cancellation restores stock through the administrator workflow.
- Products are deactivated rather than permanently deleted to preserve historical order references.
- AI care and forecasting endpoints include rate-limiting controls. AI usage analytics are client-reported and are not proof of recommendation accuracy or sales attribution.
AI features and responsible use
Feature	Method and purpose
AI search	Gemini catalogue-grounded recommendations, with browser semantic retrieval as a fallback for eligible failures
Chatbot	Browser-side semantic matching with catalogue constraints; not a multi-turn general-purpose assistant
Plant Match	Preference-based matching using location, light, experience, watering, size, category and budget
AI plant care	Authenticated Gemini-assisted guidance for plants in the customer's collection
Demand forecasting	Weighted recent and historical daily sales averages; optional Gemini explanation of aggregate results


Recommendations are decision support, not guarantees of plant survival or safety. Unconfirmed attributes should not be treated as facts. Do not rely on AI output for pet toxicity or medical advice. Forecasting is advisory, does not automatically alter stock, and has not been validated against live commercial demand.

Product images are illustrative; AI-generated botanical imagery may not accurately represent every species. See [image-generation documentation](docs/AI_PLANT_IMAGES.md) for the optional upload workflow. That workflow uses separate GitHub Actions secrets (OPENAI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) and may incur API charges. These secrets are not required for normal storefront operation.
Testing and continuous integration
The Next.js CI workflow in .github/workflows/deno.yml runs on pushes and pull requests targeting main, using Node.js 22, npm ci, ESLint and a production build.

The team maintains functional, security and deployment evidence in the repository and accompanying assessment Evidence Pack. Selected records include:
- [Week 6 security test record](Evidence/test-record.md) and workshop sandbox tests.
- [Local catalogue verification](Evidence/A3-local-catalogue/test-record.md).
- [Forecast evaluation results](Evidence/admin-dashboard/forecast-evaluation.json).
- [Chatbot evidence](docs/chatbot-evidence/).
To reproduce the standalone synthetic forecasting evaluation with Python 3:
python scripts/evaluate-demand-forecast.py
The evaluation compares the weighted forecast with a baseline across synthetic demand scenarios. It is not a live sales validation. CI checks do not replace end-to-end, accessibility, security or concurrency testing. A full automated regression suite is not supplied.
Deployment
The assessment application is hosted on Vercel. To deploy another instance, import the authorised GitHub repository into Vercel, select Node.js 22, configure the environment variables above, connect the prepared Supabase project, and deploy. Update Supabase Auth redirect settings for the new domain. Verify the catalogue, authentication, checkout and protected administrator routes after deployment.

The team's recorded production verification on 9 December 2026 identified main-branch commit 3d72bb5, successful GitHub Actions workflow #167 and a Vercel deployment marked Ready. This is a historical verification record, not a guarantee of current availability.
Team 01
Member	Allocated responsibilities
Karina Yasinska	Team leadership, backend, frontend, data and review
Aakash Balaji	Repository, Supabase, Vercel, backend and review
Shubhi Chaudhary	Frontend, backend and review
Arjan Madam	Testing, review and data
Prem Kumar Arugolla	Backend development
Suryateja Kancharla	Testing


These are allocated responsibilities, not a measure of individual effort. Detailed contributions are recorded through Planner, commits, pull requests and the group portfolio.
Known limitations
- Customer returns and contact-form functionality are not implemented in the inspected release.
- Permanent product deletion is replaced by reversible deactivation; administrator customer management is read-only.
- Review display is implemented; review submission and customer account editing require further independent verification.
- Concurrent checkout behaviour has not been independently demonstrated through a simultaneous-purchase test.
- Complete clean-environment database restoration requires additional hosted schema and catalogue data as described above.
- AI accuracy, accessibility compliance and live demand forecasting have not been comprehensively validated.
- This is an educational prototype, not a production-ready commercial service.
Licence and acknowledgements
The repository retains the MIT licence and copyright notice of the Aston University DG4AGA teaching team for the starter software. Third-party dependencies and AI models remain subject to their respective licences and terms. The team should retain source and permission records for catalogue data and media; the repository licence does not automatically establish rights to all such assets.

PlantWISE extends the Aston University teaching scaffold through Team 01's project work. AI-assisted development and generated imagery should be acknowledged in accordance with the module's assessment requirements. The group portfolio contains the team's detailed AI-use declaration and evaluation.

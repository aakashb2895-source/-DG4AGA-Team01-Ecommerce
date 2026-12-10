# PlantWISE – DG4AGA E-commerce Team 01

PlantWISE is an AI-enhanced e-commerce platform developed for the 2026/27 DG4AGA Group Portfolio at Aston University. The platform provides an online plant-shopping experience, combining conventional e-commerce functionality with intelligent plant recommendations, personalised plant care and inventory management.

**Live website:** https://dg-4-aga-team01-ecommerce.vercel.app/

## What is included

- A responsive Next.js interface supporting desktop and mobile devices.
- A catalogue of 209 plant products with AI-generated product imagery.
- Product search, category filtering and price filtering.
- Customer registration, authentication and account management.
- Shopping basket and simulated checkout.
- Customer order history and product reviews.
- AI-powered product search using Google Gemini.
- Semantic search and a plant-shopping chatbot using Hugging Face Transformers.
- Personalised Plant Match recommendations.
- Personal plant collections, care journals and reminders.
- AI-assisted plant care guidance.
- Administrator dashboard with product creation, editing and deactivation.
- Category management, customer overview and order management.
- Inventory monitoring and low-stock alerts.
- Sales analytics and AI usage analytics.
- Demand forecasting to support inventory planning.
- Supabase authentication, PostgreSQL database and Row Level Security (RLS).
- Automated GitHub Actions checks and Vercel deployment.

## Technology stack

- **Frontend:** Next.js, React and TypeScript.
- **Backend:** Next.js API routes and PostgreSQL database functions.
- **Database and authentication:** Supabase.
- **Artificial intelligence:** Google Gemini and Hugging Face Transformers.
- **Deployment:** Vercel.
- **Version control and continuous integration:** GitHub and GitHub Actions.
- **Project management:** Microsoft Planner.

## Quick start

1. Clone the project repository:

   `git clone https://github.com/aakashb2895-source/-DG4AGA-Team01-Ecommerce.git`

2. Open the project directory and ensure Node.js 22 or later and npm are installed.

3. Create a Supabase project and initialise the database using `supabase/schema.sql` and the applicable migration files in `supabase/migrations/`, in chronological order.

4. Copy `.env.example` to `.env.local` and configure the Supabase project URL and public publishable/anon key.

5. Configure the server-side Gemini API key to enable Gemini-powered features.

6. Install the project dependencies using `npm ci`.

7. Run `npm run lint` and `npm run build` to validate the application.

8. Run `npm run dev` to start the local development server.

9. Open `http://localhost:3000` in your browser.

10. For production deployment, import the repository into Vercel and configure the required environment variables.

Keep the environment-variable name `NEXT_PUBLIC_SUPABASE_ANON_KEY`, even when Supabase labels the copied value as a publishable key. Never commit `.env.local`, passwords, service-role keys, Gemini API keys or real personal/payment data.

Full reproduction of the hosted environment may additionally require catalogue data, storage assets and database configuration. Clean-environment restoration has not been independently verified.

## Customer and administrator access

Customers can register through the application to access shopping, simulated checkout, order history and personalised plant-care features.

Administrator access requires an appropriately authorised account. Administrative routes and operations are protected through server-side authorisation and database security policies.

Assessment account credentials, where required, should be shared separately through an approved secure channel rather than published in this repository.

## Artificial intelligence features

PlantWISE integrates AI to support product discovery, customer decision-making and inventory planning.

- **AI Search:** Interprets natural-language shopping requirements and recommends catalogue products.
- **Semantic Search:** Uses sentence embeddings to identify relevant products based on query similarity.
- **Shopping Chatbot:** Provides catalogue-based product recommendations.
- **Plant Match:** Recommends plants according to customer preferences, experience, lighting conditions and budget.
- **AI Plant Care:** Provides personalised plant-care guidance.
- **Demand Forecasting:** Uses weighted historical demand calculations to estimate future inventory requirements, with optional AI-generated explanations.

AI recommendations are advisory and may be inaccurate. Product imagery is AI-generated and intended for illustration. Plant-care recommendations should not replace professional advice.

## Security and inventory management

The application incorporates the following controls:

- Supabase authentication and role-based access.
- Row Level Security policies to restrict unauthorised data access.
- Server-side input validation and administrator authorisation.
- Transactional checkout with stock and price validation.
- Duplicate-order prevention through idempotent order requests.
- Restricted order-status transitions.
- Rate limiting for selected AI operations.
- Product deactivation rather than permanent deletion to preserve historical order references.

Active products with stock quantities between one and five units are classified as low stock. Products with zero units are classified as out of stock. This threshold provides a practical early warning for administrators rather than a demand-calibrated replenishment rule.

## Testing and deployment

The project has been evaluated through functional testing, security testing, peer review, accessibility checks and automated continuous integration.

Testing activities include:

- Authentication and access-control testing.
- Row Level Security testing.
- Customer shopping and checkout workflows.
- Product search and filtering.
- Administrator functionality.
- Inventory validation.
- AI recommendation testing.
- Synthetic demand-forecasting evaluation.
- Responsive design and accessibility checks.

Detailed testing records and supporting screenshots are provided in the accompanying assessment Evidence Pack.

GitHub Actions performs automated dependency installation, linting and production-build validation. Vercel provides the hosted production environment.

## Team members

| Team member | Allocated responsibilities |
|---|---|
| Karina Yasinska | Team leadership, frontend, backend, data management and review |
| Aakash Balaji | GitHub, Supabase, Vercel, backend development and review |
| Shubhi Chaudhary | Frontend, backend development and review |
| Arjan Madam | Testing, data management and review |
| Prem Kumar Arugolla | Backend development |
| Suryateja Kancharla | Testing |

Project planning, task allocation and progress monitoring were managed through Microsoft Planner, supported by GitHub commits, pull requests and peer reviews.

## Known limitations

- Customer returns functionality is not implemented.
- A dedicated customer contact form is not implemented.
- Permanent product deletion is replaced by reversible product deactivation.
- Checkout is simulated and does not process real payments.
- AI-generated recommendations and imagery may contain inaccuracies.
- Demand forecasting has been evaluated using synthetic data rather than live commercial demand.
- Concurrent checkout behaviour has not been independently stress-tested.
- Complete database restoration and deployment reproducibility require further verification.
- Accessibility testing does not establish full WCAG compliance.

## Important assessment boundary

This project was developed from the Aston University DG4AGA E-commerce teaching scaffold and extended through team-designed functionality, technical implementation, testing and evaluation.

The platform is intended for educational and assessment purposes rather than commercial operation. Third-party libraries, AI models and services remain subject to their respective licences and terms of use.

Every team member remains responsible for understanding submitted code, including AI-assisted code. Further details of technical decisions, individual contributions, testing outcomes, responsible practice and critical evaluation are provided in the accompanying Group Portfolio and Evidence Pack.

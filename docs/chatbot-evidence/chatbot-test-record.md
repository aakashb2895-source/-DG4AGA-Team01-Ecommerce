# PlantWISE AI Chatbot – Functional Test Record

**Test Date:** 27 November 2026  
**Project:** DG4AGA Team01 – PlantWISE Ecommerce  
**Branch:** Prem-kumar/ai-chatbot-improvements  
**Environment:** Localhost:3000  
**Database:** Supabase

## 1. Testing Objective

The objective was to verify that the AI chatbot provides relevant plant recommendations based on customer budgets, plant categories, lighting conditions and maintenance preferences using live catalogue information.

## 2. Test Results

| Test ID | Test Description | Result |
|---|---|---|
| CT01 | Local application startup | PASS |
| CT02 | Chatbot interface and live catalogue retrieval | PASS |
| CT03 | Plant recommendations under £10 | Partially verified |
| CT04 | Plant recommendations under £5 | Partially verified |
| CT05 | No matching plants under £0.50 | PASS |
| CT06 | Product detail navigation | PASS |
| CT07 | Database price and stock consistency | PASS |
| CT08 | Combined budget, lighting, category and maintenance preferences | Partially verified |

## 3. Database Verification

Golden Pothos was verified across the chatbot, product details page and Supabase database.

- Product name: Golden Pothos
- Price: £8.99
- Stock quantity: 65
- Product ID: Consistent between the product page and database.

Neon Pothos was also verified against its product details page.

- Price: £8.99
- Stock quantity: 30
- Category: Indoor Plants
- Light requirements: Low to medium indirect sunlight.

## 4. Issues Identified and Resolution

The initial chatbot request returned HTTP 503 and displayed an error indicating that the live plant catalogue could not be loaded.

The local environment configuration was updated using the Supabase project URL and public publishable key. Following the configuration update, the chatbot successfully retrieved catalogue recommendations.

Dependency installation reported seven moderate and one high vulnerability. These were recorded but were not remediated as part of this functional testing activity.

## 5. Evidence Screenshots

All uploaded functional testing screenshots are available in the following evidence folder:

[View Chatbot Testing Screenshots](./Screenshots/)

The evidence includes chatbot functionality, budget filtering, no-match handling, product navigation and combined preference testing.

Budget filtering and combined preference matching remain partially verified.
## 6. Conclusion

The AI chatbot successfully retrieved live catalogue recommendations, displayed product information, handled unavailable results and provided working product navigation.

Sample product prices and stock quantities were consistent across the relevant application components. Golden Pothos was independently verified against the Supabase database.

Budget filtering and combined preference matching demonstrated promising results. However, these tests remain partially verified because complete evidence for every returned recommendation and preference constraint has not been independently confirmed.

Testing was performed locally without modifying the shared database records or production application code.

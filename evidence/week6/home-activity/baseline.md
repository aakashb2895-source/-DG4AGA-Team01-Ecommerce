# Week 6 - Baseline Record

**Project:** DG4AGA Team 01 E-commerce  
**Website:** PlantWISE  
**Branch:** Prem-kumar/week6-security-improvement

## Current Behaviour

The PlantWISE application uses Supabase Authentication.

During earlier checks, the Supabase Security Advisor initially displayed three warnings.

Two warnings concerned execution permissions on the `public.handle_new_user()` SECURITY DEFINER function.

After the execution permissions were revoked from the `PUBLIC`, `anon`, and `authenticated` roles, a SQL verification query returned `false` for both anonymous and authenticated execution permissions.

The Security Advisor subsequently displayed one remaining warning concerning leaked password protection.

A separate registration attempt displayed the message "Error sending confirmation email". The authentication logs indicated that the default email service was restricted to sending test emails to authorised addresses.

## Risk

Overly broad execution permissions on a SECURITY DEFINER function may increase security exposure.

Disabled leaked password protection means known compromised passwords are not automatically rejected through that feature.

Email delivery restrictions may prevent some users from completing registration.

These are observed configuration issues and potential risks, not proof of a successful security exploit.

## Affected Component

- Supabase Authentication
- PostgreSQL function `public.handle_new_user()`
- Email confirmation and password security settings

## Evidence

Earlier Supabase Security Advisor screenshots showed three warnings initially and one warning after the function permission changes.

SQL query results showed:

- `anon_can_execute = false`
- `authenticated_can_execute = false`

Authentication logs showed an email delivery error during registration.

Sanitised screenshots will be added to the `screenshots/` directory.

## Checked By

Prem Kumar — initial checks.

Independent review by another team member is pending.

## Rollback Plan

No additional production configuration changes will be made as part of this evidence-recording activity.

If a future change causes a problem, stop testing and notify the team. Review the previous configuration and agree on a safe restoration procedure before making any further changes.

Do not restore broad SECURITY DEFINER execution permissions without a security review.

# abufatimastore
abu fatima store oman 

## Customer accounts

The static website includes `account.html` for customer registration, sign-in, and
password reset. Supabase Auth handles passwords; this site never stores passwords
in browser storage. Registration collects a username, email, and password. Sign-in
uses the email and password.

To connect it:

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/schema.sql` to create the profiles table,
   enable row-level security, and enforce unique usernames.
3. Copy the project URL and the **publishable/anon key** into `account-config.js`.
   Never use a Supabase `service_role` key in this website.
4. In Supabase Auth URL Configuration, set the website URL and add the deployed
   `/account.html` URL to the allowed redirect URLs for email confirmation and
   password recovery.
5. Deploy the site. Open **Account** from the main navigation to create or sign in
   to an account.

Email/password accounts and confirmation delivery must be enabled/configured in
the Supabase project. The account page will show setup guidance until valid
project credentials are added.

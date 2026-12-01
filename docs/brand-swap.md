# Swapping in the real logo and Canva screens

Everything brand-related is read from one file: `src/brand.ts`.

1. Put the files in `public/brand/` (for example `logo-white.svg`, `logo-navy.svg`, `auth-illustration.svg`).
2. In `src/brand.ts`, set the paths:
   - `logoOnDark`: logo on the navy header and sidebar (white version)
   - `logoOnLight`: logo on white surfaces (navy version)
   - `authIllustration`: the picture on the Sign In / Sign Up header
   - `gradientFrom` / `gradientTo`: the header gradient colours (now #0A0F6E → #1E258F)
3. Leave a path as `null` to keep the built-in placeholder.

No other file needs to change. The sign-in/sign-up layout itself is in
`src/app/(auth)/auth-shell.tsx` if the Canva screens need a different arrangement.

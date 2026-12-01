// THE ONE FILE TO EDIT when the real brand assets arrive. See docs/brand-swap.md.
//
// 1. Put the files in public/brand/ (for example public/brand/logo-white.svg).
// 2. Set the paths below. Leave a value as null to keep the built-in placeholder.
// Nothing else in the code needs to change: the sign-in/sign-up header, the desktop
// sidebar and the auth illustration all read from here.

export const brand = {
  /** Logo shown on the navy header and sidebar (white or light version). */
  logoOnDark: null as string | null, // e.g. "/brand/logo-white.svg"
  /** Logo on white surfaces, if one is ever needed (dark version). */
  logoOnLight: null as string | null, // e.g. "/brand/logo-navy.svg"
  /** Height of the logo in px. The width follows the file's own shape. */
  logoHeight: 28,

  /** Illustration from the Canva sign-in / sign-up screens (SVG or PNG, transparent background). */
  authIllustration: null as string | null, // e.g. "/brand/auth-illustration.svg"
  /** Height of the illustration in the navy header, px. */
  authIllustrationHeight: 132,

  /** Square app icon for the phone home screen (SVG or PNG, at least 512x512, no text).
   *  After changing it, run `node scripts/make-icons.mjs` to rebuild the PNGs. */
  appIcon: null as string | null, // e.g. "/brand/app-icon.svg"

  /** Canva header gradient. Change only if the final screens use different colours. */
  gradientFrom: "#0a0f6e",
  gradientTo: "#1e258f",
};

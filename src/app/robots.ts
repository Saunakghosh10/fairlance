import type { MetadataRoute } from "next";

// Only the public pages are worth indexing; everything else needs a sign-in.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/$", "/sign-in", "/sign-up", "/demo/"], disallow: "/" },
  };
}

import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env/public";

/** Antes do lançamento (qualquer ambiente que não seja produção), nada é rastreado. */
export default function robots(): MetadataRoute.Robots {
  if (publicEnv.NEXT_PUBLIC_APP_ENV !== "production")
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/portal", "/responder", "/design", "/guias/baixar"],
      },
    ],
    sitemap: new URL("/sitemap.xml", publicEnv.NEXT_PUBLIC_SITE_URL).toString(),
  };
}

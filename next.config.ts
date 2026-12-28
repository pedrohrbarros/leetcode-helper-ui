import type { NextConfig } from "next";
import { config } from "./src/config";

const next_config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Login goes through this site, so the browser saves the session cookie here and not on the backend.
  rewrites: async () => [
    { source: "/auth/:path*", destination: `${config.api_url}/auth/:path*` },
  ],
};

export default next_config;

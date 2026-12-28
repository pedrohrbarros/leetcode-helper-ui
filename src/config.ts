if (!process.env.API_URL) {
  throw new Error("Missing environment variable: API_URL. Add it to .env.local");
}

export const config = {
  api_url: process.env.API_URL,
};

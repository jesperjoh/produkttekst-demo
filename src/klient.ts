import OpenAI from "openai";

const endpoint = process.env.AZURE_ENDPOINT;
const apiKey = process.env.AZURE_API_KEY;
const deployment = process.env.AZURE_DEPLOYMENT;

if (!endpoint || !apiKey || !deployment) {
  throw new Error("Mangler AZURE_ENDPOINT, AZURE_API_KEY eller AZURE_DEPLOYMENT i .env (se .env.example)");
}

// Foundry tager den almindelige OpenAI-klient på /openai/v1. Kun origin bruges,
// så det er ligegyldigt, om man har kopieret hele adressen fra portalen.
export const klient = new OpenAI({
  baseURL: `${new URL(endpoint).origin}/openai/v1`,
  apiKey,
  maxRetries: 5,
});

export const model = deployment;

// Vektorer (embeddings) til "Find varen". Kun nødvendig der, så den kræves først, når den bruges.
export function vektorModel(): string {
  const d = process.env.AZURE_EMBEDDING_DEPLOYMENT;
  if (!d) throw new Error("Mangler AZURE_EMBEDDING_DEPLOYMENT i .env (se .env.example)");
  return d;
}

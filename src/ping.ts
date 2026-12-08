// Første test: virker forbindelsen til Foundry?
import { klient, model } from "./klient.js";

const svar = await klient.chat.completions.create({
  model,
  messages: [{ role: "user", content: "Svar med ét ord på dansk: virker forbindelsen?" }],
});

console.log(`Deployment: ${model}`);
console.log(`Model ifølge svaret: ${svar.model}`);
console.log(`Svar: ${svar.choices[0]?.message?.content}`);
console.log(`Tokens: ${svar.usage?.prompt_tokens} ind, ${svar.usage?.completion_tokens} ud`);

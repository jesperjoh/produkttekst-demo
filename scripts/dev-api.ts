// Lokal udgave af /api/oversaet og /api/find til udvikling (npm run dev:api). Samme behandlere som Azure Functions.
import { createServer } from "node:http";
import { adgangOk, behandl, Ugyldig } from "../src/behandl.js";
import { find } from "../src/find.js";

const RUTER: Record<string, (body: unknown) => Promise<unknown>> = { "/api/oversaet": behandl, "/api/find": find };

createServer(async (req, res) => {
  const svar = (status: number, data: unknown) =>
    res.writeHead(status, { "content-type": "application/json; charset=utf-8" }).end(JSON.stringify(data));

  const behandler = RUTER[req.url ?? ""];
  if (req.method !== "POST" || !behandler) return svar(404, { fejl: "Findes ikke" });
  if (!adgangOk(req.headers["x-demo-kode"] as string | undefined)) return svar(401, { fejl: "Forkert adgangskode" });

  let krop = "";
  for await (const del of req) krop += del;
  try {
    svar(200, await behandler(JSON.parse(krop)));
  } catch (e) {
    if (e instanceof Ugyldig || e instanceof SyntaxError) return svar(400, { fejl: e.message });
    console.error(e);
    svar(500, { fejl: "Noget gik galt på serveren" });
  }
}).listen(7071, () => console.log("API kører på http://localhost:7071/api/oversaet og /api/find"));

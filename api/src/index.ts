// Azure Functions-udgaven af /api/oversaet (Static Web Apps). Samme behandler som den lokale server.
import { app } from "@azure/functions";
import { adgangOk, behandl, Ugyldig } from "../../src/behandl.js";

app.http("oversaet", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: async (req, ctx) => {
    if (!adgangOk(req.headers.get("x-demo-kode"))) return { status: 401, jsonBody: { fejl: "Forkert adgangskode" } };
    try {
      return { jsonBody: await behandl(await req.json()) };
    } catch (e) {
      if (e instanceof Ugyldig || e instanceof SyntaxError) return { status: 400, jsonBody: { fejl: e.message } };
      ctx.error(e);
      return { status: 500, jsonBody: { fejl: "Noget gik galt på serveren" } };
    }
  },
});

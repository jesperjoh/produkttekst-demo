// Azure Functions-udgaven af /api/oversaet og /api/find (Static Web Apps). Samme behandlere som den lokale server.
import { app, type HttpRequest, type InvocationContext } from "@azure/functions";
import { adgangOk, behandl, Ugyldig } from "../../src/behandl.js";
import { find } from "../../src/find.js";

const rute = (behandler: (body: unknown) => Promise<unknown>) => async (req: HttpRequest, ctx: InvocationContext) => {
  if (!adgangOk(req.headers.get("x-demo-kode"))) return { status: 401, jsonBody: { fejl: "Forkert adgangskode" } };
  try {
    return { jsonBody: await behandler(await req.json()) };
  } catch (e) {
    if (e instanceof Ugyldig || e instanceof SyntaxError) return { status: 400, jsonBody: { fejl: e.message } };
    ctx.error(e);
    return { status: 500, jsonBody: { fejl: "Noget gik galt på serveren" } };
  }
};

app.http("oversaet", { methods: ["POST"], authLevel: "anonymous", handler: rute(behandl) });
app.http("find", { methods: ["POST"], authLevel: "anonymous", handler: rute(find) });

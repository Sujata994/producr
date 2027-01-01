import type { APIRoute } from "astro";

import { buildProducrProjectFileJsonSchema } from "@t3tools/shared/producrProjectFile";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(buildProducrProjectFileJsonSchema(), null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });

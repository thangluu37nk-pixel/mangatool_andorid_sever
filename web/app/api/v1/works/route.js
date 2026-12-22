import { listWorks } from "../../../../lib/catalog.js";

export function GET(request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json({ works: listWorks(query) });
}

import { getWork } from "../../../../../lib/catalog.js";

export async function GET(_request, { params }) {
  const { workId } = await params;
  const work = getWork(workId);
  return work
    ? Response.json({ work })
    : Response.json({ error: "work_not_found" }, { status: 404 });
}

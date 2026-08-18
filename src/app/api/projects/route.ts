import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { desc } from "drizzle-orm";
export async function GET(){
  const db=getDb();
  const rows=await db.select().from(projects).orderBy(desc(projects.createdAt)).all();
  return Response.json(rows);
}

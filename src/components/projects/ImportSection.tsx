"use client";
import { useRouter } from "next/navigation";
import { ImportDropzone } from "./ImportDropzone";
export function ImportSection({ onImported }: { onImported?: (id: string) => void } = {}){
  const router=useRouter();
  return <ImportDropzone onImported={(id)=> { if (onImported) onImported(id); else router.push(`/projects/${id}`); }} />;
}

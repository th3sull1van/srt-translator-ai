"use client";
import { useRouter } from "next/navigation";
import { ImportDropzone } from "./ImportDropzone";
export function ImportSection(){
  const router=useRouter();
  return <ImportDropzone onImported={(id)=> router.push(`/projects/${id}`)} />;
}

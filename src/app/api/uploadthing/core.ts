// src/app/api/uploadthing/core.ts

import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@/auth";

const f = createUploadthing();

export const ourFileRouter = {
  // Allow PDFs, Images, and generic files up to 16MB and 10 files per upload
  projectAttachment: f({ 
    image: { maxFileSize: "4MB", maxFileCount: 10 }, 
    pdf: { maxFileSize: "16MB", maxFileCount: 10 }, 
    blob: { maxFileSize: "16MB", maxFileCount: 10 } 
  })
    .middleware(async () => {
      const session = await auth();
      if (!session?.user) throw new UploadThingError("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // This code RUNS ON YOUR SERVER after upload
      return { uploadedBy: metadata.userId, url: file.url, name: file.name };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
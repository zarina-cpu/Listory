import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const Bucket = "images";
const s3 = new S3Client({ forcePathStyle: true });

export const putImage = (Key: string, Body: Uint8Array, ContentType: string) =>
  s3.send(new PutObjectCommand({ Bucket, Key, Body, ContentType }));

export const imageUrl = (Key: string) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket, Key }), { expiresIn: 3600 });

/** Rows are already gone at this point, so a storage failure is logged, not returned to the user. */
export async function removeImages(keys: string[]) {
  const results = await Promise.allSettled(
    keys.map((Key) => s3.send(new DeleteObjectCommand({ Bucket, Key }))),
  );
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed) console.error(`Failed to delete ${failed} image(s) from storage`);
}

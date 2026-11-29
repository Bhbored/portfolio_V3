import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../env.ts";
import { HttpError } from "../errors.ts";

function client(): S3Client {
  if (
    !env.r2ServiceUrl ||
    !env.r2AccessKey ||
    !env.r2SecretKey ||
    !env.r2BucketName
  ) {
    throw new HttpError(500, "R2 is not configured");
  }
  return new S3Client({
    region: "auto",
    endpoint: env.r2ServiceUrl,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.r2AccessKey,
      secretAccessKey: env.r2SecretKey,
    },
  });
}

export function publicMediaUrl(value: unknown): string {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
    return trimmed;
  }
  if (!env.r2PublicUrlBase) return trimmed;
  return `${env.r2PublicUrlBase}/${trimmed.replace(/^\/+/, "")}`;
}

export function publicMediaList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return values.map((item) => publicMediaUrl(item)).filter(Boolean);
}

export async function uploadToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  if (!env.r2PublicUrlBase) {
    throw new HttpError(500, "R2_PUBLIC_URL_BASE is not configured");
  }
  const s3 = client();
  await s3.send(
    new PutObjectCommand({
      Bucket: env.r2BucketName,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    }),
  );
  return `${env.r2PublicUrlBase}/${params.key}`;
}

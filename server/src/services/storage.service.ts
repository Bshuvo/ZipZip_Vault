import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { env } from "../config/env.js";

let s3: S3Client | undefined;

function getS3Client(): S3Client {
  if (s3) return s3;

  const { S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } =
    env;

  if (
    !S3_ENDPOINT ||
    !S3_REGION ||
    !S3_ACCESS_KEY_ID ||
    !S3_SECRET_ACCESS_KEY ||
    !env.S3_BUCKET
  ) {
    throw new Error("Supabase S3 environment variables are not configured");
  }

  s3 = new S3Client({
    forcePathStyle: true,
    region: S3_REGION,
    endpoint: S3_ENDPOINT,
    credentials: {
      accessKeyId: S3_ACCESS_KEY_ID,
      secretAccessKey: S3_SECRET_ACCESS_KEY,
    },
  });

  return s3;
}

function getBucket(): string {
  if (!env.S3_BUCKET) {
    throw new Error("S3_BUCKET is not configured");
  }
  return env.S3_BUCKET;
}

function validateKey(key: string) {
  if (!/^[a-f0-9]{48}$/.test(key)) {
    throw new Error("Invalid storage key");
  }
}

export const storage = {
  async save(data: Buffer): Promise<string> {
    const key = randomBytes(24).toString("hex");

    await getS3Client().send(
      new PutObjectCommand({
        Bucket: getBucket(),
        Key: key,
        Body: data,
        ContentLength: data.length,
      }),
    );

    return key;
  },

  async stream(key: string): Promise<Readable> {
    validateKey(key);

    const result = await getS3Client().send(
      new GetObjectCommand({
        Bucket: getBucket(),
        Key: key,
      }),
    );

    if (!result.Body || typeof (result.Body as Readable).pipe !== "function") {
      throw new Error("Supabase returned no readable file stream");
    }

    return result.Body as Readable;
  },

  async remove(key: string): Promise<void> {
    validateKey(key);

    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: getBucket(),
        Key: key,
      }),
    );
  },
};

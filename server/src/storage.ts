import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const BUCKET = "uploads";

const s3 = new S3Client({ forcePathStyle: true });

export async function smokeObjectStorage(): Promise<{ key: string; body: string }> {
  const key = `smoke/${Date.now()}.txt`;
  const body = "movietelle-neon-smoke";
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: "text/plain",
    }),
  );
  const got = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  const downloaded = (await got.Body?.transformToString()) ?? "";
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
  return { key, body: downloaded };
}

/* eslint-disable init-declarations */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
import { ConfigValues, SecretKeys, type SecretValues } from "@snappy/config";
import { _, MimeType } from "@snappy/core";

const clientFrom = (source: SecretValues) =>
  new Bun.S3Client({
    accessKeyId: ConfigValues.required(source, SecretKeys.s3AccessKey),
    bucket: ConfigValues.required(source, SecretKeys.s3Bucket),
    endpoint: `https://s3.regru.cloud`,
    region: `ru-1`,
    secretAccessKey: ConfigValues.required(source, SecretKeys.s3SecretKey),
    virtualHostedStyle: false,
  });

let cached: Bun.S3Client | undefined;
const client = () => (cached ??= clientFrom(ConfigValues.values()));
const imageData = (src: Buffer | string) => (_.isString(src) ? Buffer.from(src.split(`,`)[1] ?? ``, `base64`) : src);

const user = (userId: string) => {
  const key = (path: string) => `public/${userId}/${path}`;

  const putPng = async (path: string, src: Buffer | string) =>
    client().write(key(path), imageData(src), { type: MimeType.imagePng });

  const stream = (path: string) => client().file(key(path)).stream();
  const remove = async (path: string) => client().delete(key(path));

  const purge = async () => {
    const list = async (token?: string) => {
      const listed = await client().list({ continuationToken: token, prefix: key(``) });
      await Promise.all(
        (listed.contents ?? []).map(async item => {
          await client().delete(item.key);
        }),
      );
      if (listed.isTruncated === true && listed.nextContinuationToken !== undefined) {
        await list(listed.nextContinuationToken);
      }
    };

    await list();
  };

  return { id: userId, purge, putPng, remove, stream };
};

export const S3Core = { user };

export type S3Core = typeof S3Core;

export type S3CoreUser = ReturnType<typeof user>;

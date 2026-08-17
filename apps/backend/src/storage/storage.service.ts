import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';

/**
 * Thin wrapper around an S3-compatible client. Defaults to DigitalOcean
 * Spaces via S3_ENDPOINT, but any S3-compatible provider (AWS S3, R2, MinIO
 * for local dev) works by swapping env vars — nothing here is DO-specific.
 */
@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(private config: ConfigService) {
    this.bucket = this.config.get<string>('s3.bucket')!;
    this.publicBaseUrl = this.config.get<string>('s3.publicBaseUrl')!;
    this.client = new S3Client({
      endpoint: this.config.get<string>('s3.endpoint'),
      region: this.config.get<string>('s3.region'),
      credentials: {
        accessKeyId: this.config.get<string>('s3.accessKeyId')!,
        secretAccessKey: this.config.get<string>('s3.secretAccessKey')!,
      },
      forcePathStyle: false,
    });
  }

  /** Returns a presigned PUT URL the browser can upload directly to, plus the final public URL. */
  async createPresignedUploadUrl(
    folder: string,
    contentType: string,
  ): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
    const extension = contentType.split('/')[1] ?? 'bin';
    const key = `${folder}/${uuid()}.${extension}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ACL: 'public-read',
    });

    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: 300 });
    const publicUrl = `${this.publicBaseUrl}/${key}`;

    return { uploadUrl, publicUrl, key };
  }
}

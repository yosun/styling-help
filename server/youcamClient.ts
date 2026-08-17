import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const projectRoot = fs.existsSync(path.join(__dirname, '..', 'public'))
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, '../..');

export interface YouCamTryOnRequest {
  userImageUrl: string;
  garmentImageUrl: string;
  garmentCategory?: 'upper_body' | 'lower_body' | 'dress' | 'overall';
}

export interface YouCamTryOnResult {
  success: boolean;
  provider: 'youcam_vto' | 'local_preview_fallback';
  imageUrl: string;
  taskId?: string;
  processingTimeMs: number;
  error?: string;
}

export class YouCamClient {
  private apiKey: string;
  private baseUrl = 'https://yce-api-01.makeupar.com';

  constructor() {
    this.apiKey = process.env.YOUCAM_KEY || '';
    if (!this.apiKey) {
      console.warn('[YouCamClient] WARNING: YOUCAM_KEY is not defined in environment.');
    } else {
      console.log('[YouCamClient] Initialized (API key present).');
    }
  }

  /**
   * Uploads an in-memory buffer directly to YouCam /s2s/v2.0/file S3 infrastructure,
   * returning a valid file_id for subsequent task endpoints.
   */
  async uploadBuffer(buffer: Buffer, fileName: string, contentType: string): Promise<string> {
    console.log(`[YouCamClient] Registering buffer with YouCam S2S: ${fileName} (${buffer.length} bytes, ${contentType})...`);

    const regRes = await fetch(`${this.baseUrl}/s2s/v2.0/file`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: [
          {
            file_name: fileName,
            file_size: buffer.length,
            content_type: contentType,
          },
        ],
      }),
    });

    if (!regRes.ok) {
      const err = await regRes.text();
      throw new Error(`YouCam /s2s/v2.0/file registration failed (${regRes.status}): ${err}`);
    }

    const regData: any = await regRes.json();
    const fileItem = regData?.data?.files?.[0];
    const fileId = fileItem?.file_id;
    const uploadUrl = fileItem?.requests?.[0]?.url;

    if (!fileId || !uploadUrl) {
      throw new Error(`YouCam /s2s/v2.0/file response did not return file_id or upload URL: ${JSON.stringify(regData)}`);
    }

    console.log(`[YouCamClient] Uploading binary to YouCam S3 (file_id: ${fileId.substring(0, 16)}...)...`);

    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(buffer.length),
      },
      body: buffer,
    });

    if (!putRes.ok) {
      const err = await putRes.text();
      throw new Error(`S3 direct upload failed (${putRes.status}): ${err}`);
    }

    console.log(`[YouCamClient] Binary uploaded successfully to YouCam: file_id = ${fileId}`);
    return fileId;
  }

  /**
   * Uploads a local file to YouCam /s2s/v2.0/file S3 infrastructure,
   * returning a valid file_id for subsequent task endpoints.
   */
  async uploadLocalFile(localFilePath: string): Promise<string> {
    if (!fs.existsSync(localFilePath)) {
      throw new Error(`Local file not found for upload: ${localFilePath}`);
    }

    const fileBuffer = fs.readFileSync(localFilePath);
    const fileName = path.basename(localFilePath);
    const ext = path.extname(localFilePath).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    return this.uploadBuffer(fileBuffer, fileName, contentType);
  }

  /**
   * Resolves an image URL, local path, or data URI to either a direct public URL
   * or a YouCam-registered file_id.
   *
   * Accurately intercepts local uploads (e.g. /uploads/portrait-*.jpg or http://localhost:3000/uploads/...)
   * so they are uploaded to YouCam S3 instead of sending unreachable localhost URLs to YouCam.
   */
  private async resolveImageParam(imagePathOrUrl: string): Promise<{ url?: string; fileId?: string }> {
    if (!imagePathOrUrl) {
      throw new Error('resolveImageParam: imagePathOrUrl is required');
    }

    // 1. Check for Base64 Data URL (e.g. data:image/jpeg;base64,...)
    if (imagePathOrUrl.startsWith('data:image/')) {
      const match = imagePathOrUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        const contentType = match[1];
        const base64Data = match[2];
        const buffer = Buffer.from(base64Data, 'base64');
        const ext = contentType.includes('png') ? '.png' : contentType.includes('webp') ? '.webp' : '.jpg';
        const fileName = `upload-${Date.now()}${ext}`;
        const fileId = await this.uploadBuffer(buffer, fileName, contentType);
        return { fileId };
      }
    }

    // 2. Check if this is a local disk file or server upload URL
    let pathOrFilename = imagePathOrUrl;
    let isLocalOrServerUrl = false;

    if (imagePathOrUrl.startsWith('http://') || imagePathOrUrl.startsWith('https://')) {
      try {
        const parsedUrl = new URL(imagePathOrUrl);
        const host = parsedUrl.hostname.toLowerCase();
        if (
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '0.0.0.0' ||
          host === '::1' ||
          parsedUrl.pathname.includes('/uploads/') ||
          parsedUrl.pathname.includes('/models/') ||
          parsedUrl.pathname.includes('/garments/') ||
          parsedUrl.pathname.includes('/eyewear/') ||
          parsedUrl.pathname.includes('/earrings/')
        ) {
          isLocalOrServerUrl = true;
          pathOrFilename = parsedUrl.pathname;
        }
      } catch {
        // Not a standard URL
      }
    }

    // If it's a local path or local/server URL, search disk
    if (!imagePathOrUrl.startsWith('http://') && !imagePathOrUrl.startsWith('https://') || isLocalOrServerUrl) {
      const cleanPath = pathOrFilename.startsWith('/') ? pathOrFilename.slice(1) : pathOrFilename;
      const fileName = path.basename(pathOrFilename);

      const candidatePaths = [
        path.join(projectRoot, 'uploads', fileName),
        path.join(process.cwd(), 'uploads', fileName),
        path.join(projectRoot, 'public', cleanPath),
        path.join(process.cwd(), 'public', cleanPath),
        path.join(projectRoot, cleanPath),
        path.join(process.cwd(), cleanPath),
        path.resolve(cleanPath),
        path.resolve(pathOrFilename),
      ];

      for (const diskPath of candidatePaths) {
        if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
          console.log(`[YouCamClient] Resolved local file on disk: ${diskPath}`);
          const fileId = await this.uploadLocalFile(diskPath);
          return { fileId };
        }
      }

      // If it was a local URL but file wasn't found directly on disk, fetch it internally
      if (isLocalOrServerUrl && (imagePathOrUrl.startsWith('http://') || imagePathOrUrl.startsWith('https://'))) {
        console.log(`[YouCamClient] Fetching local URL buffer: ${imagePathOrUrl}`);
        try {
          const fetchRes = await fetch(imagePathOrUrl);
          if (fetchRes.ok) {
            const arrayBuf = await fetchRes.arrayBuffer();
            const buffer = Buffer.from(arrayBuf);
            const contentType = fetchRes.headers.get('content-type') || 'image/jpeg';
            const fileId = await this.uploadBuffer(buffer, fileName || `custom-${Date.now()}.jpg`, contentType);
            return { fileId };
          }
        } catch (fetchErr) {
          console.warn(`[YouCamClient] Failed to fetch local URL:`, fetchErr);
        }
      }
    }

    // 3. Truly remote public internet URL (e.g. Unsplash, CDN)
    return { url: imagePathOrUrl };
  }

  /**
   * Performs Generative Apparel Virtual Try-On via YouCam S2S v2.0 API.
   *
   * CONTRACT:
   * - If YouCam succeeds, returns provider: 'youcam_vto' with the CDN rendered image.
   * - If YouCam fails or encounters timeout, returns provider: 'local_preview_fallback'
   *   with clear diagnostic error details. NEVER silently substitutes fallback as YouCam.
   */
  async tryOnApparel(req: YouCamTryOnRequest): Promise<YouCamTryOnResult> {
    const startTime = Date.now();

    if (!this.apiKey) {
      return {
        success: false,
        provider: 'local_preview_fallback',
        imageUrl: req.userImageUrl,
        processingTimeMs: Date.now() - startTime,
        error: 'YOUCAM_KEY is missing from environment.',
      };
    }

    try {
      console.log(`[YouCamClient] Preparing Apparel VTO task...`);
      console.log(`  Source: ${req.userImageUrl.substring(0, 60)}...`);
      console.log(`  Garment: ${req.garmentImageUrl.substring(0, 60)}...`);

      // Resolve user image and garment image (handles local files via /s2s/v2.0/file upload)
      const srcResolved = await this.resolveImageParam(req.userImageUrl);
      const refResolved = await this.resolveImageParam(req.garmentImageUrl);

      const taskPayload: any = {
        garment_category: req.garmentCategory || 'upper_body',
      };

      if (srcResolved.fileId) {
        taskPayload.src_file_id = srcResolved.fileId;
      } else {
        taskPayload.src_file_url = srcResolved.url;
      }

      if (refResolved.fileId) {
        taskPayload.ref_file_id = refResolved.fileId;
      } else {
        taskPayload.ref_file_url = refResolved.url;
      }

      console.log(`[YouCamClient] Submitting to YouCam /s2s/v2.0/task/cloth:`, taskPayload);

      const submitRes = await fetch(`${this.baseUrl}/s2s/v2.0/task/cloth`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskPayload),
      });

      if (!submitRes.ok) {
        const errText = await submitRes.text();
        console.error(`[YouCamClient] Task submission failed (${submitRes.status}):`, errText);
        return {
          success: false,
          provider: 'local_preview_fallback',
          imageUrl: req.userImageUrl,
          processingTimeMs: Date.now() - startTime,
          error: `YouCam API Error (${submitRes.status}): ${errText}`,
        };
      }

      const submitData: any = await submitRes.json();
      const taskId = submitData?.data?.task_id;

      if (!taskId) {
        return {
          success: false,
          provider: 'local_preview_fallback',
          imageUrl: req.userImageUrl,
          processingTimeMs: Date.now() - startTime,
          error: `YouCam response did not return a task_id: ${JSON.stringify(submitData)}`,
        };
      }

      console.log(`[YouCamClient] Task created (${taskId}). Polling for result...`);

      // Poll task status (up to 15 attempts, 2s interval = 30s max)
      const maxAttempts = 15;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        await new Promise((r) => setTimeout(r, 2000));

        const pollRes = await fetch(`${this.baseUrl}/s2s/v2.0/task/cloth/${taskId}`, {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        });

        if (!pollRes.ok) {
          console.warn(`[YouCamClient] Poll attempt ${attempt} returned HTTP ${pollRes.status}`);
          continue;
        }

        const pollData: any = await pollRes.json();
        const taskStatus = pollData?.data?.task_status;

        console.log(`[YouCamClient] Poll ${attempt}/${maxAttempts}: status = ${taskStatus}`);

        if (taskStatus === 'success' || taskStatus === 'completed') {
          const resultUrl = pollData?.data?.results?.url;
          if (resultUrl) {
            console.log(`[YouCamClient] VTO succeeded in ${Date.now() - startTime}ms: ${resultUrl.substring(0, 70)}...`);
            return {
              success: true,
              provider: 'youcam_vto',
              imageUrl: resultUrl,
              taskId,
              processingTimeMs: Date.now() - startTime,
            };
          }
        }

        if (taskStatus === 'error' || taskStatus === 'failed') {
          const errMsg = pollData?.data?.error || 'Unknown VTO processing error';
          console.error(`[YouCamClient] VTO task failed on server:`, errMsg);
          return {
            success: false,
            provider: 'local_preview_fallback',
            imageUrl: req.userImageUrl,
            taskId,
            processingTimeMs: Date.now() - startTime,
            error: `YouCam server processing failed: ${errMsg}`,
          };
        }
      }

      // Polling timeout
      console.warn(`[YouCamClient] Polling timed out after 30s for task ${taskId}`);
      return {
        success: false,
        provider: 'local_preview_fallback',
        imageUrl: req.userImageUrl,
        taskId,
        processingTimeMs: Date.now() - startTime,
        error: 'YouCam VTO processing timed out after 30 seconds.',
      };
    } catch (err: any) {
      console.error(`[YouCamClient] Network or execution error:`, err);
      return {
        success: false,
        provider: 'local_preview_fallback',
        imageUrl: req.userImageUrl,
        processingTimeMs: Date.now() - startTime,
        error: `Client network exception: ${err?.message || err}`,
      };
    }
  }
}

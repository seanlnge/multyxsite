import {
    CopyObjectCommand,
    DeleteObjectCommand,
    DeleteObjectsCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "~/env";
import type { Workspace } from "~/server/db/schema";

// Initialize AWS client
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AMAZON_ACCESS_KEY,
        secretAccessKey: env.AMAZON_SECRET_KEY
    }
});

export async function GetAvatarPutUrl(userId: string) {
    return await getSignedUrl(s3Client, new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: `images/${userId}`
    }), { expiresIn: 3600 });
}

export async function GetPresignedImageGetUrl(gameId: number) {
    const key = `deployment/${gameId}/image.png`;

    return await getSignedUrl(s3Client, new GetObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
    }), { expiresIn: 3600 });
}

export async function GetPresignedImagePutUrl(gameId: number) {
    const key = `deployment/${gameId}/image.png`;

    return await getSignedUrl(s3Client, new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
    }), { expiresIn: 3600 });
}

export async function StoreDefaultAvatar(userId: string) {
    await s3Client.send(new CopyObjectCommand({
        Bucket: env.S3_BUCKET,
        CopySource: `${env.S3_BUCKET}/images/default_avatar.png`,
        Key: `images/${userId}`,
        ContentType: "image/png"
    }));
}

export async function DeleteServerFiles(gameId: number) {
    await s3Client.send(new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: gameId + "/build.zip",
    }));
}

export async function DeleteClientFiles(gameId: number, version: string) {
    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: `client/${gameId}_${version}/`
    }));
    if(!objects.Contents?.length) return;
    
    await s3Client.send(new DeleteObjectsCommand({
        Bucket: env.S3_BUCKET,
        Delete: {
            Objects: objects.Contents?.map(obj => ({
                Key: obj.Key
            }))
        }
    }));
}

/**
 * Copy template code from one game to another
 * @param copyGameId Game ID to copy from
 * @param newGameId Game ID to copy to
 * @param codes Map of old code IDs to new code IDs
 */
export async function CopyTemplateCode(copyGameId: number, newGameId: number, codes: Map<string, string>) {
    const oldPrefix = `templates/${copyGameId}/0/backend/`;
    const newPrefix = `workspace/${newGameId}/0/backend/`;

    await Promise.all(Array.from(codes.entries()).map(async ([oldId, newId]) => {
        if(!oldId || !newId) return Promise.resolve();

        return await s3Client.send(new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            CopySource: `${env.S3_BUCKET}/${oldPrefix}${oldId}`,
            Key: newPrefix + newId,
        }));
    }));
}

/**
 * Delete code files from an S3 bucket
 * @param gameId Game ID
 * @param codeIds Code IDs
 */
export async function DeleteCodeFiles(gameId: number, codeIds: string[]) {
    if(codeIds.length == 0) return;

    const keyPrefix = `workspace/${gameId}/0/backend/`;

    const objects = codeIds.map(codeId => ({ Key: keyPrefix + codeId }));

    const deleteCommand = new DeleteObjectsCommand({
        Bucket: env.S3_BUCKET,
        Delete: { Objects: objects }
    });

    await s3Client.send(deleteCommand);
}

/**
 * Get presigned urls for all the codes for a workspace
 * @param workspace Workspace to get presigned urls for
 * @returns Presigned urls for all codes
 */
export async function GetPresignedCodes(workspace: Workspace) {
    const keyPrefix = `workspace/${workspace.gameId}/0/backend/`;
    if(!workspace.codes) return {} as Record<string, string>;

    const presigns = workspace.codes.map(async uuid => ({
        uuid,
        url: await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: keyPrefix + uuid
        }), { expiresIn: 60 * 60 * 24 })
    }));

    const codes = await Promise.all(presigns);
    return codes.reduce((acc, code) => {
        acc[code.uuid] = code.url;
        return acc;
    }, {} as Record<string, string>);
}

/**
 * Create a presigned url to put a code into an S3 bucket
 * @param gameId Game ID
 * @param codeId Code ID
 * @returns Presigned url
 */
export async function CreatePresignedCodePut(gameId: number, codeId: string) {
    const key = `workspace/${gameId}/0/backend/${codeId}`;

    return await getSignedUrl(s3Client, new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
    }), { expiresIn: 15 });
}


/**
 * Get presigned GET URLs for template images
 * @param gameId Game ID
 * @param templateNodeIds Template node IDs
 * @returns Presigned GET URLs for template images
 */
export async function CreateTemplateImageGetUrls(gameId: number, templateNodeIds: string[]): Promise<Record<string, string>> {
    const urls: Record<string, string> = {};
    
    await Promise.all(templateNodeIds.map(async (nodeId) => {
        const key = `workspace/${gameId}/templates/${nodeId}.png`;
        urls[nodeId] = await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 60 * 60 * 24 });
    }));
    
    return urls;
}

/**
 * Get presigned PUT URLs for template images
 * @param gameId Game ID
 * @param templateNodeIds Template node IDs
 * @returns Presigned PUT URLs for template images
 */
export async function CreateTemplateImagePutUrls(gameId: number, templateNodeIds: string[]): Promise<Record<string, string>> {
    const urls: Record<string, string> = {};
    
    await Promise.all(templateNodeIds.map(async (nodeId) => {
        const key = `workspace/${gameId}/templates/${nodeId}.png`;
        const putUrl = await getSignedUrl(s3Client, new PutObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key,
            ContentType: "image/png"
        }), { expiresIn: 60 * 15 }); // 15 minutes
        
        urls[nodeId] = putUrl;
    }));
    
    return urls;
}
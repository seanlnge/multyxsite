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

export async function CopyTemplateEntities(copyGameId: number, newGameId: number, entities: Map<string, string>) {
    const oldPrefix = `templates/${copyGameId}/entities/`;
    const newPrefix = `workspace/${newGameId}/entities/`;

    await Promise.all(Array.from(entities.entries()).map(async ([oldId, newId]) => {
        if(!oldId || !newId) return Promise.resolve();
        console.log(oldPrefix+oldId+".png", newPrefix+newId+".png")
        
        return await s3Client.send(new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            CopySource: `${env.S3_BUCKET}/${oldPrefix}${oldId}.png`,
            Key: `${newPrefix}${newId}.png`,
        }));
    }));
}

/**
 * Get presigned GET URLs for entity images
 * @param gameId Game ID
 * @param entityNodeIds Entity node IDs
 * @returns Presigned GET URLs for entity images
 */
export async function CreateEntityImageGetUrls(gameId: number, entityNodeIds: string[]): Promise<Record<string, string>> {
    const urls: Record<string, string> = {};
    
    await Promise.all(entityNodeIds.map(async (nodeId) => {
        const key = `workspace/${gameId}/entities/${nodeId}.png`;
        urls[nodeId] = await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 60 * 60 * 24 });
    }));
    
    return urls;
}

/**
 * Get presigned GET URLs for template entity images
 * @param templateGameId Template Game ID
 * @param entityMap Map of old entity IDs to new entity IDs
 * @returns Presigned GET URLs for entity images
 */
export async function CreateTemplateEntityImageGetUrls(templateGameId: number, entityMap: Map<string, string>): Promise<Record<string, string>> {
    const urls: Record<string, string> = {};

    await Promise.all(Array.from(entityMap.entries()).map(async ([oldId, newId]) => {
        const key = `templates/${templateGameId}/entities/${oldId}.png`;
        urls[newId] = await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 60 * 60 * 24 });
    }));

    return urls;
}

/**
 * Get presigned PUT URLs for entity images
 * @param gameId Game ID
 * @param entityNodeIds Entity node IDs
 * @returns Presigned PUT URLs for entity images
 */
export async function CreateEntityImagePutUrls(gameId: number, entityNodeIds: string[]): Promise<Record<string, string>> {
    const urls: Record<string, string> = {};
    
    await Promise.all(entityNodeIds.map(async (nodeId) => {
        const key = `workspace/${gameId}/entities/${nodeId}.png`;
        const putUrl = await getSignedUrl(s3Client, new PutObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key,
            ContentType: "image/png"
        }), { expiresIn: 60 * 15 }); // 15 minutes
        
        urls[nodeId] = putUrl;
    }));
    
    return urls;
}
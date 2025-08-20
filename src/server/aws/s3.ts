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
import crypto from "crypto";

import { DeploymentConfiguration } from ".";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";
import { GenerateTemplate, Template } from "~/lib/templates";
import { Workspace } from "~/server/db/schema";
import { ExtensionToContentType } from "~/lib/utils";

// Initialize AWS client
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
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


export async function CreatePresignedPut(gameId: number, workspace: "server" | "client", filename: string) {
    const key = `workspace/${gameId}/${workspace}/${filename}`;

    return await getSignedUrl(s3Client, new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
    }), { expiresIn: 15 });
}

export async function DeleteGameFiles(gameId: number, workspace: "server" | "client", filenames: string[]) {
    if(filenames.length == 0) return;

    const keyPrefix = `workspace/${gameId}/${workspace}/`;

    const objects = filenames.map(filename => ({ Key: keyPrefix + filename }));

    const deleteCommand = new DeleteObjectsCommand({
        Bucket: env.S3_BUCKET,
        Delete: { Objects: objects }
    });

    await s3Client.send(deleteCommand);
}

export async function LoadPresignedGets(gameId: number, workspace: "server" | "client") {
    const keyPrefix = `workspace/${gameId}/${workspace}/`;
    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: keyPrefix
    }));

    // Get the Key of each object and remove anything with `/` as last character (folders)
    const keys = (objects.Contents ?? []).map(obj => obj.Key!).filter(key => 
        key.split(keyPrefix)[1] != "" && key.split(keyPrefix)[1] != "Dockerfile" && key.split(keyPrefix)[1] != "buildspec.yml"
    );

    const presigns = keys.map(async key => ({
        file: key.split(keyPrefix)[1]!,
        url: await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 3600 })
    }));

    return await Promise.all(presigns);
}

/**
 * Store client files inside an S3 bucket with key `{gameId}_{hash}/{file}`
 * @param config Deployment configuration settings
 * @returns Hash to counter CDN caching
 */
export async function StoreServerFiles(config: DeploymentConfiguration) {
    const workspacePrefix = `workspace/${config.gameId}/server/`;

    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: workspacePrefix
    }));
    const keys = (objects.Contents ?? []).map(obj => ({
        version: obj.ETag!,
        key: obj.Key!
    }));

    // Sort keys by ETag to ensure hash is same no matter what order ListObjectsV2Command returns objects in
    keys.sort((a, b) => a.version > b.version ? 1 : -1);

    const dockerfileCommand = await s3Client.send(new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: workspacePrefix + "Dockerfile",
        Body: GenerateDockerImage(config)
    }));

    const buildspecCommand = await s3Client.send(new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: workspacePrefix + "buildspec.yml",
        Body: GenerateBuildspec(config)
    }));
    if(!dockerfileCommand.ETag || !buildspecCommand.ETag) return;

    // Hash all the server files to see if redeployment needed
    const hashStart = dockerfileCommand.ETag + buildspecCommand.ETag;
    const buffer = Buffer.from(keys.reduce((a, c) => a + c.version, hashStart));
    const hash = crypto.hash("sha-256", buffer, "base64url");

    return hash;
}

/**
 * Store client files inside an S3 bucket with key `{gameId}_{hash}/{file}`
 * @param config Deployment configuration settings
 * @returns Hash to counter CDN caching
 */
export async function StoreClientFiles(config: DeploymentConfiguration, previousHash: string = "") {
    const workspacePrefix = `workspace/${config.gameId}/client/`;
    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: workspacePrefix
    }));
    const keys = (objects.Contents ?? []).map(obj => ({
        version: obj.ETag!,
        key: obj.Key!
    }));

    // Sort keys by ETag to ensure hash is same no matter what order ListObjectsV2Command returns objects in
    keys.sort((a, b) => a.version > b.version ? 1 : -1);

    const buffer = Buffer.from(keys.reduce((a, c) => a + c.version, ""));
    const hash = crypto.hash("sha-256", buffer, "base64url");
    if(hash === previousHash) return hash;

    // Send all CopyObjectCommand commands at same time and wait for  
    await Promise.all(keys.map(async ({ key }) => {
        const workspaceKey = key.split(workspacePrefix)[1];

        // Get content type through file extension
        const ext = key.split('.').slice(-1)[0] as keyof typeof ExtensionToContentType;
        const contentType = ExtensionToContentType[ext] ?? "application/octet-stream";

        await s3Client.send(new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            CopySource: `${env.S3_BUCKET}/${key}`,
            Key: `client/${config.gameId}_${hash}/${workspaceKey}`,
            MetadataDirective: "REPLACE",
            ContentType: contentType,
            ContentDisposition: "inline" // let it display on client page instead of download
        }));
    }));

    return hash;
}

export async function DeleteServerFiles(gameId: number) {
    await s3Client.send(new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: gameId + "/build.zip",
    }));
}

export async function DeleteClientFiles(gameId: number, hash: string) {
    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: `client/${gameId}_${hash}/`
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

export async function CopyTemplate(gameId: number, template: Template = "basic") {
    const templatePrefix = `templates/${template}/`;
    const gamePrefix = `workspace/${gameId}/`;

    const objects = await s3Client.send(new ListObjectsV2Command({
        Bucket: env.S3_BUCKET,
        Prefix: templatePrefix
    }));
    
    const templateKeys = (objects.Contents ?? []).map(obj => obj.Key!);

    await Promise.all(templateKeys.map(async key => {
        const workspaceKey = key.split(templatePrefix)[1];
        if(!workspaceKey) return;

        return await s3Client.send(new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            CopySource: `${env.S3_BUCKET}/${key}`,
            Key: gamePrefix + workspaceKey,
        }))
    }));
}


/* Multyx IDE */

/**
 * Store a template in an S3 bucket MULTYX IDE ONLY
 * @param gameId Game ID
 * @param code Code object
 */
export async function StoreTemplateCode(gameId: number, code: { [key: string]: string }) {
    const workspacePrefix = `workspace/${gameId}/0/backend/`;

    await Promise.all(Object.entries(code).map(async ([key, value]) => {
        if(!value) return Promise.resolve();

        return await s3Client.send(new PutObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: workspacePrefix + key,
            Body: value,
            ContentType: "application/x-typescript"
        }));
    }));
}

/**
 * Delete code files from an S3 bucket MULTYX IDE ONLY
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
 * Get presigned urls for all the codes for a workspace MULTYX IDE ONLY
 * @param workspace Workspace to get presigned urls for
 * @returns Presigned urls for all codes
 */
export async function GetPresignedCodes(workspace: Workspace) {
    const keyPrefix = `workspace/${workspace.gameId}/0/backend/`;
    if(!workspace.codes) return {} as { [key: string]: string };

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
    }, {} as { [key: string]: string });
}

/**
 * Create a presigned url to put a code into an S3 bucket MULTYX IDE ONLY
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

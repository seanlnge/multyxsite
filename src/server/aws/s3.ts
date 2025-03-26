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

import { type Template } from "../workspace";
import { DeploymentConfiguration } from ".";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";

// Initialize AWS client
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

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

export async function CreatePresignedPut(gameId: number, workspace: "server" | "client", path: string[]) {
    const key = `workspace/${gameId}/${workspace}/${path.join('/')}`;

    return await getSignedUrl(s3Client, new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
    }), { expiresIn: 15 });
}

export async function DeleteGameFiles(gameId: number, workspace: "server" | "client", paths: string[][]) {
    const keyPrefix = `workspace/${gameId}/${workspace}/`;

    const objects = paths.map(path => ({ Key: keyPrefix + path.join("/") }));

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
    const keys = (objects.Contents ?? []).map(obj => obj.Key!).filter(key => key.slice(-1)[0] != "/");

    const presigns = keys.map(async key => ({
        file: key.split(keyPrefix)[1]!,
        url: await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 3600 })
    }));

    return await Promise.all(presigns);
}
/* 
export async function StoreServerFiles(config: DeploymentConfiguration) {
    const zip = new JSZip();

    // Loop through all files in folder and add file to zip
    function recurse(folder: FolderStructure, path: string[] = []) {
        for(const child of folder.children) {
            const childPath = [...path, child.name];

            if("children" in child) {
                recurse(child, childPath);
                continue;
            }

            zip.file(childPath.join('/'), child.content);
        }
    }
    recurse(config.serverFiles);
    
    const file = await zip.generateAsync({ type: 'nodebuffer' });
    
    await s3Client.send(new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: config.gameId + '/build.zip',
        Body: file
    }));
}

const ExtensionToContentType = {
    "html": "text/html",
    "css": "text/css",
    "js": "text/javascript",
    "json": "application/json",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp"
};

/**
 * Store client files inside an S3 bucket with key `{gameId}_{hash}/{file}`
 * @param config Deployment configuration settings
 * @param hash Hash to counter CDN caching
 *
export async function StoreClientFiles(config: DeploymentConfiguration, hash: string) {
    const files: PutObjectCommand[] = [];

    // Loop through all files in folder and add put command to list
    function recurse(folder: FolderStructure, path: string[] = []) {
        for(const child of folder.children) {
            const childPath = [...path, child.name];

            if("children" in child) {
                recurse(child, childPath);
                continue;
            }

            const extension = childPath.slice(-1)[0]?.split('.').slice(-1)[0];
            const contentType = ExtensionToContentType[extension as keyof typeof ExtensionToContentType] ?? "application/octet-stream";

            files.push(new PutObjectCommand({
                Bucket: env.S3_BUCKET,
                Key: `client/${config.gameId}_${hash}/${childPath.join('/')}`,
                Body: child.content,
                ContentType: contentType,
                ContentDisposition: "inline" // let it display on client page instead of download
            }));
        }
    }
    recurse(config.clientFiles);

    await Promise.all(files.map(cmd => s3Client.send(cmd)));
} */

/**
 * Store client files inside an S3 bucket with key `{gameId}_{hash}/{file}`
 * @param config Deployment configuration settings
 * @returns Hash to counter CDN caching
 */
export async function StoreServerFiles(config: DeploymentConfiguration, previousHash: string = "") {
    const workspacePrefix = `workspace/${config.gameId}/server/`;
    const deploymentPrefix = `deployment/${config.gameId}/code/`;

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
        Key: deploymentPrefix + "/Dockerfile",
        Body: GenerateDockerImage(config)
    }));

    const buildspecCommand = await s3Client.send(new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: deploymentPrefix + "/buildspec.yml",
        Body: GenerateBuildspec(config)
    }));
    if(!dockerfileCommand.ETag || !buildspecCommand.ETag) return;

    // Hash all the server files to see if redeployment needed
    const hashStart = dockerfileCommand.ETag + buildspecCommand.ETag;
    const buffer = Buffer.from(keys.reduce((a, c) => a + c.version, hashStart));
    const hash = crypto.hash("sha-256", buffer, "base64url");
    if(hash === previousHash) return hash;

    await Promise.all(keys.map(async ({ key }) => {
        const deploymentKey = key.split(workspacePrefix)[1];

        await s3Client.send(new CopyObjectCommand({
            Bucket: env.S3_BUCKET,
            CopySource: `${env.S3_BUCKET}/${key}`,
            Key: deploymentPrefix + deploymentKey
        }));
    }));

    return hash;
}

const ExtensionToContentType = {
    "html": "text/html",
    "css": "text/css",
    "js": "text/javascript",
    "json": "application/json",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp"
};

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
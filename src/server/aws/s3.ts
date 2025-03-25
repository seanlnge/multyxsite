import {
    DeleteObjectCommand,
    DeleteObjectsCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "~/env";
import JSZip from "jszip";

import { FolderStructure } from "../workspace";
import { DeploymentConfiguration } from ".";

// Initialize AWS client
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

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

    const keys = (objects.Contents ?? []).map(obj => obj.Key!);

    const presigns = keys.map(async key => ({
        file: key.split(keyPrefix)[1]!,
        url: await getSignedUrl(s3Client, new GetObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: key
        }), { expiresIn: 3600 })
    }));

    return await Promise.all(presigns);
}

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
 */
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
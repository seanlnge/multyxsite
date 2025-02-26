import {
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";

import { env } from "~/env";
import JSZip from "jszip";

import { FolderStructure } from "../workspace";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";
import { DeploymentConfiguration } from ".";

// Initialize AWS client
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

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

    // Push dockerfile and buildspec to s3 so codebuild can create image to push to ecr
    zip.file('buildspec.yml', GenerateBuildspec(config));
    zip.file('dockerfile', GenerateDockerImage(config));
    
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

export async function StoreClientFiles(config: DeploymentConfiguration) {
    const files: PutObjectCommand[] = [];
    const nonce = (Math.floor(Math.random() * 16 ** 8)).toString(16);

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
                Key: `client/${config.gameId}_${nonce}/${childPath.join('/')}`,
                Body: child.content,
                ContentType: contentType,
                ContentDisposition: "inline"
            }));
        }
    }
    recurse(config.clientFiles);

    await Promise.all(files.map(cmd => s3Client.send(cmd)));
    return nonce;
}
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

export async function StoreClientFiles(config: DeploymentConfiguration) {
    const files: PutObjectCommand[] = [];

    // Loop through all files in folder and add put command to list
    function recurse(folder: FolderStructure, path: string[] = []) {
        for(const child of folder.children) {
            const childPath = [...path, child.name];

            if("children" in child) {
                recurse(child, childPath);
                continue;
            }

            files.push(new PutObjectCommand({
                Bucket: env.S3_BUCKET,
                Key: `client/${config.gameId}/${childPath.join('/')}`,
                Body: child.content
            }));
        }
    }
    recurse(config.clientFiles);

    await Promise.all(files.map(cmd => s3Client.send(cmd)));
}
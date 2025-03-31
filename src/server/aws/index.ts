import {
    GetPresignedImagePutUrl,
    GetPresignedImageGetUrl,
    LoadPresignedGets,
    CreatePresignedPut,
    DeleteGameFiles,
    DeleteClientFiles,
    DeleteServerFiles,
    CopyTemplate,
    StoreClientFiles,
    StoreServerFiles
} from "./s3";

import { GetRunningGameData } from "./redis";
import { CheckDeployFlowStatus, StartDeployFlow, StartUndeployFlow } from "./sfn";
import type { VCPUOptions } from "../db/schema";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";
import { PullFromGitHub } from './lambda';

export type DeploymentConfiguration = {
    gameId: number;
    region: string;
    technology: "javascript" | "typescript";
    runCommand: string;
    vCPU: typeof VCPUOptions[number];
    gbRAM: string;
    terminationMinutes: number;
    maxPlayers: number;
    forceSignIn: boolean;
};

export const aws = {
    lambda: {
        PullFromGitHub
    },
    build: {
        GenerateBuildspec,
        GenerateDockerImage,
    },
    s3: {
        // Store deployed files
        StoreServerFiles,
        StoreClientFiles,
        GetPresignedImagePutUrl,
        GetPresignedImageGetUrl,

        // Delete deployed files
        DeleteServerFiles,
        DeleteClientFiles,

        // Workspace files
        CopyTemplate,
        LoadPresignedGets,
        CreatePresignedPut,
        DeleteGameFiles,
    },
    sfn: {
        StartDeployFlow,
        StartUndeployFlow,
        CheckDeployFlowStatus
    },
    redis: {
        GetRunningGameData
    }
};
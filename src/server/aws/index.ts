import type { FolderStructure } from "../workspace";
import { LoadPresignedGets, CreatePresignedPut, DeleteGameFiles, DeleteClientFiles, DeleteServerFiles, StoreClientFiles, StoreServerFiles } from "./s3";
import { GetRunningGameData } from "./redis";
import { CheckDeployFlowStatus, StartDeployFlow, StartUndeployFlow } from "./sfn";
import type { VCPUOptions } from "../db/schema";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";

export type DeploymentConfiguration = {
    gameId: number;
    region: string;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
    vCPU: typeof VCPUOptions[number];
    gbRAM: string;
    terminationMinutes: number;
    maxPlayers: number;
    forceSignIn: boolean;
};

export const aws = {
    build: {
        GenerateBuildspec,
        GenerateDockerImage,
    },
    s3: {
        StoreServerFiles,
        StoreClientFiles,

        // Delete deployed files
        DeleteServerFiles,
        DeleteClientFiles,

        // Workspace files
        LoadPresignedGets,
        CreatePresignedPut,
        DeleteGameFiles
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
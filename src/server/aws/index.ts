import type { FolderStructure } from "../workspace";
import { CreatePresignedGets, CreatePresignedPuts, DeleteClientFiles, DeleteServerFiles, StoreClientFiles, StoreServerFiles } from "./s3";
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
        DeleteServerFiles,
        DeleteClientFiles,
        CreatePresignedGets,
        CreatePresignedPuts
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
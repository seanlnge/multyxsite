import * as s3 from "./s3";
import * as sfn from "./sfn";
import * as redis from "./redis";
import * as build from "./buildfiles";
import * as lambda from './lambda';
import * as cloudwatch from './cloudwatch';
import { VCPUOptions } from "../db/schema";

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
    lambda, build, s3, sfn, redis, cloudwatch
};
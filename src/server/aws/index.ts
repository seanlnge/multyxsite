import * as s3 from "./s3";
import * as sfn from "./sfn";
import * as redis from "./redis";
import * as lambda from './lambda';
import * as cloudwatch from './cloudwatch';

export type DeploymentConfiguration = {
    gameId: number;
    terminationMinutes: number;
    maxPlayers: number;
    forceSignIn: boolean;
    version: string;
};

export const aws = {
    lambda, s3, sfn, redis, cloudwatch
};
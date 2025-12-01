import { createClient } from "redis";
import { env } from "~/env";
import type { DeploymentConfiguration } from ".";

export const client = createClient({
    username: env.REDIS_USERNAME,
    password: env.REDIS_PASSWORD,
    socket: {
        host: env.REDIS_HOST,
        port: parseInt(env.REDIS_PORT)
    }
}).on('error', err => console.log('Redis Client Error', err));

export async function ConnectRedis() {
    if(client.isOpen) return;
    await client.connect();
}

export type DeploymentCache = {
    players: number,
    status: string,
    vcpu: string,
    gbram: string,
    serverFolderHash: string,
    clientFolderHash: string,
    maxPlayers: number,
    terminationMinutes: number,
    forceSignIn: boolean,
    tokensUsed: number,
    ip: string,
    port: number,
    arn: string
};

export async function GetRunningGameData(gameId: number) {
    await ConnectRedis();

    const gameObject = await client.hGetAll(`game:${gameId}`) as Record<string, string>;
    const gameAsString = JSON.parse(JSON.stringify(gameObject)) as Record<string, string>;
    if(!gameAsString || Object.keys(gameAsString).length == 0) return null;

    return {
        players: parseInt(gameAsString.players ?? "0"),
        status: gameAsString.status ?? "stopped",
        vcpu: gameAsString.vcpu ?? "1",
        gbram: gameAsString.gbram ?? "1",
        serverFolderHash: gameAsString.serverFolderHash ?? "",
        clientFolderHash: gameAsString.clientFolderHash ?? "",
        forceSignIn: gameAsString.forceSignIn == "1",
        maxPlayers: parseInt(gameAsString.maxPlayers ?? "0"),
        terminationMinutes: parseInt(gameAsString.terminationMinutes ?? "0"),
        tokensUsed: parseFloat(gameAsString.tokensUsed ?? "0"),
        ip: gameAsString.ip ?? "",
        port: parseInt(gameAsString.port ?? "0"),
        arn: gameAsString.arn ?? ""
    };    
}

export async function UpdateRunningGame(config: DeploymentConfiguration) {
    await ConnectRedis();
    
    const cacheKey = `game:${config.gameId}`;
    await client.hSet(cacheKey, "maxPlayers", config.maxPlayers);
    await client.hSet(cacheKey, "forceSignIn", config.forceSignIn ? 1 : 0);
    await client.hSet(cacheKey, "terminationMinutes", config.terminationMinutes);
    return;
}
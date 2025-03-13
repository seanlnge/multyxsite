import { createClient } from "redis";
import { env } from "~/env";
import { DeploymentConfiguration } from ".";

const client = createClient({
    username: env.REDIS_USERNAME,
    password: env.REDIS_PASSWORD,
    socket: {
        host: env.REDIS_HOST,
        port: parseInt(env.REDIS_PORT)
    }
}).on('error', err => console.log('Redis Client Error', err));

async function ConnectRedis() {
    if(client.isOpen) return;
    await client.connect();
}

export async function GetRunningGameData(gameId: number) {
    await ConnectRedis();

    const game = await client.hGetAll(`game:${gameId}`) as Record<string, string | number>;
    if(typeof game.players == "string") game.players = parseInt(game.players);

    return game as {
        ip: string,
        players: number,
        status: string,
        arn: string,
        vcpu: string,
        gbram: string,
        serverFolderHash: string,
        clientFolderHash: string,
        maxPlayers: number,
        terminationMinutes: number,
        forceSignIn: 0 | 1
    } | undefined;
}

export async function UpdateRunningGame(config: DeploymentConfiguration) {
    await ConnectRedis();
    
    const cacheKey = `game:${config.gameId}`;
    await client.hSet(cacheKey, "maxPlayers", config.maxPlayers);
    await client.hSet(cacheKey, "forceSignIn", config.forceSignIn ? 1 : 0);
    await client.hSet(cacheKey, "terminationMinutes", config.terminationMinutes);
    return;
}
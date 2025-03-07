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

export async function GetRunningSpaceData(spaceId: number) {
    await ConnectRedis();

    const space = await client.hGetAll(`space:${spaceId}`) as Record<string, string | number>;
    if(typeof space.players == "string") space.players = parseInt(space.players);

    return space as {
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

export async function UpdateRunningSpace(config: DeploymentConfiguration) {
    await ConnectRedis();
    
    const cacheKey = `space:${config.spaceId}`;
    await client.hSet(cacheKey, "maxPlayers", config.maxPlayers);
    await client.hSet(cacheKey, "forceSignIn", config.forceSignIn ? 1 : 0);
    await client.hSet(cacheKey, "terminationMinutes", config.terminationMinutes);
    return;
}
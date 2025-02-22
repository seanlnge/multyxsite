import { createClient } from "redis";
import { env } from "~/env";

const client = createClient({
    username: env.REDIS_USERNAME,
    password: env.REDIS_PASSWORD,
    socket: {
        host: env.REDIS_HOST,
        port: parseInt(env.REDIS_PORT)
    }
}).on('error', err => console.log('Redis Client Error', err));

async function ConnectRedis() {
    if(client.isReady) return;
    await client.connect();
}

export async function CacheRunningIp(gameId: number, ipAddress: string) {
    await ConnectRedis();
    await client.set(gameId.toString(), ipAddress);
}

export async function GetRunningIp(gameId: number) {
    await ConnectRedis();
    return await client.get(gameId.toString());
}
import { createClient } from "redis";
import { env } from "~/env";

const client = createClient({
    username: env.REDIS_USERNAME,
    password: env.REDIS_PASSWORD,
    socket: {
        host: env.REDIS_HOST,
        port: parseInt(env.REDIS_PORT)
    }
});

client.on('error', err => console.log('Redis Client Error', err));
client.connect();

export async function CacheRunningIp(gameId: number, ipAddress: string) {
    await client.set(gameId.toString(), ipAddress);
}
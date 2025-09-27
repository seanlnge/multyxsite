import { CloudWatchLogsClient, DescribeLogStreamsCommand, GetLogEventsCommand } from '@aws-sdk/client-cloudwatch-logs';
import { env } from '~/env';

const logsClient = new CloudWatchLogsClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AMAZON_ACCESS_KEY,
        secretAccessKey: env.AMAZON_SECRET_KEY,
    }
});

/**
 * Fetches and logs CloudWatch log stream details for the given ECS task ARN.
 */
export async function getEcsTaskLogStreams(gameId: number): Promise<{ message: string, timestamp: number }[]> {
    const logStreamName = await logsClient.send(new DescribeLogStreamsCommand({
        logGroupName: `multyx`,
        logStreamNamePrefix: `game-server-${gameId}/game-server/`,
        limit: 50,
    })).then(r => r.logStreams?.sort((a, b) => b.lastEventTimestamp! - a.lastEventTimestamp!)?.[0]?.logStreamName);
    if(!logStreamName) return [];

    const messages: { message: string, timestamp: number }[] = [];
    let backwardsToken: string | undefined;

    for(let i=0; i<10 || messages.length < 100; i++) {
        const { events, nextBackwardToken } = await logsClient.send(
            new GetLogEventsCommand({
                logGroupName: `multyx`,
                logStreamName,
                limit: 100,
                nextToken: backwardsToken,
            })
        );

        const parsedEvents = events?.map(event => ({
            message: event.message!,
            timestamp: event.timestamp!
        })).filter(v => v.message && v.timestamp) ?? [];
        messages.unshift(...parsedEvents);
        
        if(backwardsToken === nextBackwardToken) break;
        backwardsToken = nextBackwardToken;
    }

    return messages;
}
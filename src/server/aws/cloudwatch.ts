import { ECSClient, DescribeTasksCommand, DescribeTaskDefinitionCommand } from '@aws-sdk/client-ecs';
import { CloudWatchLogsClient, DescribeLogStreamsCommand, GetLogEventsCommand } from '@aws-sdk/client-cloudwatch-logs';
import { env } from '~/env';

const ecsClient = new ECSClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY,
    },
});
const logsClient = new CloudWatchLogsClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY,
    }
});

/**
 * Fetches and logs CloudWatch log stream details for the given ECS task ARN.
 *
 * @param taskArn - The ARN of the ECS task
 * @param clusterName - The ECS cluster name or ARN (defaults to 'default')
 */
export async function getEcsTaskLogStreams(taskArn: string): Promise<string[]> {
    const describeTasksResponse = await ecsClient.send(
        new DescribeTasksCommand({ cluster: "multyx-game-cluster", tasks: [taskArn] })
    );

    if (!describeTasksResponse.tasks || describeTasksResponse.tasks.length === 0) {
        throw new Error(`ECS task not found: ${taskArn}`);
    }

    const task = describeTasksResponse.tasks[0];
    const taskDefinitionArn = task?.taskDefinitionArn!;

    // 2. Describe the task definition to retrieve container definitions (which include log configuration)
    const describeTaskDefResponse = await ecsClient.send(
        new DescribeTaskDefinitionCommand({ taskDefinition: taskDefinitionArn })
    );

    const containerDefs = describeTaskDefResponse.taskDefinition?.containerDefinitions || [];
    const taskId = taskArn.split('/').pop()!;

    const messages: string[] = [];
    for (const containerDef of containerDefs) {
        const logConfig = containerDef.logConfiguration;
        if (logConfig?.logDriver !== 'awslogs') continue;

        const options = logConfig.options as Record<string, string>;
        const logGroupName = options['awslogs-group'];
        const streamPrefix = options['awslogs-stream-prefix'];
        
        const logStreamName = `${streamPrefix}/${containerDef.name}/${taskId}`;

        const { events } = await logsClient.send(
            new GetLogEventsCommand({
                logGroupName,
                logStreamName,
            })
        );
        events?.forEach(event => {
            messages.push(event.message!);
        });
    }

    return messages;
}
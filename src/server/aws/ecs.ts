import {
    ECSClient,
    LogDriver,
    NetworkMode,
    RegisterTaskDefinitionCommand,
    RegisterTaskDefinitionCommandInput,
    RunTaskCommand,
    RunTaskCommandInput,
} from '@aws-sdk/client-ecs';

import { env } from "~/env";

const ECS_CLUSTER = 'my-ecs-cluster';

const ecsClient = new ECSClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

//executionRoleArn: `arn:aws:iam::${env.AWS_IAM_ROLE_ID}:role/<YOUR_ECS_EXECUTION_ROLE>`,
        
async function DeployECSTask(gameId: number) {
    const ContainerImage = "";

    const taskDefinitionParams: RegisterTaskDefinitionCommandInput = {
        family: `game-server-${gameId}`,
        requiresCompatibilities: ['FARGATE'],
        cpu: '512',
        memory: '1024',
        networkMode: NetworkMode.AWSVPC,
        containerDefinitions: [
            {
                name: 'game-server',
                image: ContainerImage,
                essential: true,
                environment: [
                    { name: 'S3_BUCKET', value: env.S3_BUCKET },
                    { name: 'S3_KEY', value: gameId + '/server.zip' },
                ],
                logConfiguration: {
                    logDriver: LogDriver.AWSLOGS,
                    options: {
                        'awslogs-group': '/ecs/game-server',
                        'awslogs-region': "us-east-2",
                        'awslogs-stream-prefix': gameId.toString(),
                    },
                },
            },
        ],
    };

    const registerTaskDefinitionCommand = new RegisterTaskDefinitionCommand(taskDefinitionParams);
    const taskDefinitionResponse = await ecsClient.send(registerTaskDefinitionCommand);
    const taskDefinitionArn = taskDefinitionResponse.taskDefinition?.taskDefinitionArn;

    const runTaskParams: RunTaskCommandInput = {
        cluster: ECS_CLUSTER,
        launchType: 'FARGATE',
        taskDefinition: taskDefinitionArn,
        count: 1,
        networkConfiguration: {
            awsvpcConfiguration: {
            subnets: ['subnet-xxxxxxx'],
            securityGroups: ['sg-xxxxxxx'],
            assignPublicIp: 'ENABLED',
            },
        },
    };

    const runTaskCommand = new RunTaskCommand(runTaskParams);
    const runTaskResponse = await ecsClient.send(runTaskCommand);
    console.log('ECS RunTask response:', runTaskResponse);
}
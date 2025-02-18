import {
    DescribeTasksCommand,
    ECSClient,
    LogDriver,
    NetworkMode,
    RegisterTaskDefinitionCommand,
    RegisterTaskDefinitionCommandInput,
    RunTaskCommand,
    RunTaskCommandInput,
} from '@aws-sdk/client-ecs';

import { env } from "~/env";
import { GetPublicIP } from './ec2';

const ecsClient = new ECSClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

export async function CheckDeployStatus(deploymentArn: string): Promise<{ status: string, ip?: string, reason?: string }> {
    const describeTasksCommand = new DescribeTasksCommand({
        cluster: "multyxcluster",
        tasks: [deploymentArn],
    });

    const response = await ecsClient.send(describeTasksCommand);
    if(!response.tasks?.[0]) return { status: "creating" };

    if(response.tasks[0].lastStatus == "PENDING"
    || response.tasks[0].lastStatus == "PROVISIONING") return { status: "pending" };

    const eniAttachment = response.tasks[0].attachments?.find(
        (attachment) => attachment.type === "ElasticNetworkInterface"
    );
    if(!eniAttachment) return { status: "failed", reason: "Could not find a network interface in deployment" };
    
    const eniId = eniAttachment.details?.find(
        (detail) => detail.name === "networkInterfaceId"
    );
    if(!eniId?.value) return { status: "failed", reason: "No network interface assigned to deployment" };

    return await GetPublicIP(eniId.value);
}

export async function DeployECSTask(gameId: number, region: string) {
    const GameDockerImage = `${env.AWS_CODEBUILD_ROLE_ID}.dkr.ecr.${region}.amazonaws.com/multyxecr:build-${gameId}`;

    const Subnets: string[] = [
        "subnet-04929c62a6ee471e8",
        "subnet-0429b834b47b0b233",
        "subnet-07201eb450b062419"
    ];

    const SecurityGroups: string[] = [
        "sg-0ab57577399d3ddd5"
    ];

    const ExecutionRoleArn = `arn:aws:iam::${env.AWS_CODEBUILD_ROLE_ID}:role/multyxecs`;

    const taskDefinitionParams: RegisterTaskDefinitionCommandInput = {
        family: `game-server-${gameId}`,
        requiresCompatibilities: ['FARGATE'],
        cpu: '512',
        memory: '1024',
        executionRoleArn: ExecutionRoleArn,
        networkMode: NetworkMode.AWSVPC,
        containerDefinitions: [
            {
                name: 'game-server',
                image: GameDockerImage,
                essential: true,
                logConfiguration: {
                    logDriver: LogDriver.AWSLOGS,
                    options: {
                        'awslogs-group': '/ecs/game-server',
                        'awslogs-region': region,
                        'awslogs-stream-prefix': gameId.toString(),
                    },
                },
                portMappings: [{
                    containerPort: 8443,
                    hostPort: 8443,
                    protocol: "tcp",
                }]
            },
        ],
    };

    const registerTaskDefinitionCommand = new RegisterTaskDefinitionCommand(taskDefinitionParams);
    const taskDefinitionResponse = await ecsClient.send(registerTaskDefinitionCommand);
    const taskDefinitionArn = taskDefinitionResponse.taskDefinition?.taskDefinitionArn;

    const runTaskParams: RunTaskCommandInput = {
        cluster: "multyxcluster",
        launchType: 'FARGATE',
        taskDefinition: taskDefinitionArn,
        count: 1,
        networkConfiguration: {
            awsvpcConfiguration: {
                subnets: Subnets,
                securityGroups: SecurityGroups,
                assignPublicIp: 'ENABLED',
            },
        },
    };

    const runTaskCommand = new RunTaskCommand(runTaskParams);
    const runTaskResponse = await ecsClient.send(runTaskCommand);
    return runTaskResponse.tasks?.[0]?.taskArn;
}
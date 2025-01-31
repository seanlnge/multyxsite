import {
    EC2Client,
    RunInstancesCommand,
    DescribeInstancesCommand,
    StartInstancesCommand,
    StopInstancesCommand,
    TerminateInstancesCommand,
    _InstanceType,
    RunInstancesCommandInput
} from "@aws-sdk/client-ec2";

import { env } from "~/env";

const config = {
    region: "us-east-1",
    accessKeyId: env.AWS_ACCESS_KEY,
    secretAccessKey: env.AWS_SECRET_KEY
}

async function deploy(instanceType: string, s3Bucket: string, s3Key: string) {
    const ec2 = new EC2Client({
        region: config.region,
        credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey
        }
    });

    const params: RunInstancesCommandInput = {
        ImageId: "",
        InstanceType: _InstanceType.t2_micro,
        MinCount: 1,
        MaxCount: 1,
        KeyName: "",
        SecurityGroupIds: [],
        TagSpecifications: [
            {
                ResourceType: "instance",
                Tags: [{ Key: "", Value: "" }]
            }
        ],
    };

    const deployCommand = new RunInstancesCommand(params);
    const deployResponse = await ec2.send(deployCommand);
    const instanceId = deployResponse.Instances?.[0]?.InstanceId;

    if(!instanceId) return null;

    const publicIp = deployResponse.Instances?.[0]?.PublicIpAddress;
    if(!publicIp) return null;
    
    return publicIp;
}

export const aws = {
    deploy
}
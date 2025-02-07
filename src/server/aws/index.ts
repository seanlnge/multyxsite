//import { deploy, start, terminate, undeploy } from "./ec2";
import { StoreServerFiles } from "./s3";

export const aws = {
    /* ec2: {
        deploy,
        undeploy,
        start,
        terminate,
    }, */
    s3: {
        StoreServerFiles
    }
};
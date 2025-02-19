import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
    server: {
        AUTH_SECRET:
            process.env.NODE_ENV === "production"
            ? z.string()
            : z.string().optional(),
        GOOGLE_ID: z.string(),
        GOOGLE_SECRET: z.string(),
        GITHUB_ID: z.string(),
        GITHUB_SECRET: z.string(),
        DATABASE_URL: z.string().url(),
        NODE_ENV: z
            .enum(["development", "test", "production"])
            .default("development"),
        AWS_ACCESS_KEY: z.string(),
        AWS_SECRET_KEY: z.string(),
        S3_BUCKET: z.string(),
        AWS_CODEBUILD_ROLE_ID: z.string(),
        REDIS_HOST: z.string(),
        REDIS_PORT: z.string(),
        REDIS_USERNAME: z.string(),
        REDIS_PASSWORD: z.string(),
        STEP_FUNCTION_ARN: z.string()
    },

    client: {},

    runtimeEnv: {
        AUTH_SECRET: process.env.AUTH_SECRET,
        GOOGLE_ID: process.env.GOOGLE_ID,
        GOOGLE_SECRET: process.env.GOOGLE_SECRET,
        GITHUB_ID: process.env.GITHUB_ID,
        GITHUB_SECRET: process.env.GITHUB_SECRET,
        DATABASE_URL: process.env.DATABASE_URL,
        NODE_ENV: process.env.NODE_ENV,
        AWS_ACCESS_KEY: process.env.AWS_ACCESS_KEY,
        AWS_SECRET_KEY: process.env.AWS_SECRET_KEY,
        S3_BUCKET: process.env.S3_BUCKET,
        AWS_CODEBUILD_ROLE_ID: process.env.AWS_CODEBUILD_ROLE_ID,
        REDIS_HOST: process.env.REDIS_HOST,
        REDIS_PORT: process.env.REDIS_PORT,
        REDIS_USERNAME: process.env.REDIS_USERNAME,
        REDIS_PASSWORD: process.env.REDIS_PASSWORD,
        STEP_FUNCTION_ARN: process.env.STEP_FUNCTION_ARN,
    },

    skipValidation: !!process.env.SKIP_ENV_VALIDATION,
    emptyStringAsUndefined: true,
});

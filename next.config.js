import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
    images: {
        remotePatterns: [{ hostname: "lh3.googleusercontent.com"  }],
        domains: ["lh3.googleusercontent.com", "multyx.io", "multyxbucket.s3.us-east-2.amazonaws.com"]
    },
    reactStrictMode: false
};

export default config;

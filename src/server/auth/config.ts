import { DrizzleAdapter } from "@auth/drizzle-adapter";
// getTableColumns is imported but not used
import type { DefaultSession, NextAuthConfig } from "next-auth";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import type { DefaultPostgresSchema } from "node_modules/@auth/drizzle-adapter/lib/pg";

import { db } from "~/server/db";

import {
    creatorAccounts,
    creatorSessions,
    creators,
    creatorVerificationTokens,
} from "~/server/db/schema";

/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
    interface Session extends DefaultSession {
        user: {
            id: string;
        } & DefaultSession["user"];
    }
}

// Create custom adapter to allow display name to auto-populate with user name
export function CustomDrizzleAdapter(dbref: typeof db, schema: DefaultPostgresSchema): Adapter {
    const adapter = DrizzleAdapter(dbref, schema);
  
    return {
        ...adapter,

        // @ts-expect-error - createUser method override
        async createUser(user: AdapterUser) {
            const inserted = await dbref.insert(schema.usersTable).values({
                id: user.id,
                name: user.name,
                email: user.email,
                emailVerified: user.emailVerified,
                image: user.image,
                displayName: user.name
            }).returning();

            return inserted[0];
        },
    };
}

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
    secret: process.env.AUTH_SECRET,
    providers: [
        Google({
            clientId: process.env.GOOGLE_ID,
            clientSecret: process.env.GOOGLE_SECRET,
            allowDangerousEmailAccountLinking: true,
        }),
        GitHub({
            clientId: process.env.GITHUB_ID,
            clientSecret: process.env.GITHUB_SECRET,
            allowDangerousEmailAccountLinking: true,
        })
    ],
    adapter: CustomDrizzleAdapter(db, {
        usersTable: creators,
        accountsTable: creatorAccounts,
        sessionsTable: creatorSessions,
        verificationTokensTable: creatorVerificationTokens,
    }),
    callbacks: {
        session: ({ session, user }) => ({
            ...session,
            user: {
                ...session.user,
                id: user.id
            },
        }),
    },
} satisfies NextAuthConfig;

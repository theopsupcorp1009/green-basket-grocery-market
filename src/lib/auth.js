import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URL);
const db = client.db('greenbasket-database');
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Finds the account that is about to sign in so deactivated users can be stopped
const findAccountForSession = async (userId) => {
  const id = String(userId || "").trim();
  if (!id) return null;

  if (OBJECT_ID_PATTERN.test(id)) {
    const user = await db.collection("user").findOne({ _id: new ObjectId(id) });
    if (user) return user;
  }

  return db.collection("user").findOne({ _id: id });
};

// The browser talks to Better Auth from the site origin (BETTER_AUTH_URL).
// CLIENT_URL is kept as an optional extra alias for deployments that set it.
const trustedOrigins = [
  process.env.BETTER_AUTH_URL,
  process.env.CLIENT_URL,
]
  .map((origin) => String(origin || "").trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    // No email provider is wired up for this project yet, so the reset link is
    // written to the server log. Open it in the browser to choose a new password.
    sendResetPassword: async ({ user, url }) => {
      console.log(`[auth] Password reset link for ${user.email}: ${url}`);
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },
  user: {
    additionalFields: {
      // Better Auth only saves its built-in user fields by default. Declaring
      // "role" here makes it accept the field from the sign-up form and store
      // it in the user document. When no role is sent (e.g. Google sign-in),
      // the defaultValue below is saved as "customer".
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: true,
        // Never let a client give itself "admin" or any other role.
        transform: {
          input: (value) => {
            if (value === undefined) return undefined;
            const role = String(value ?? "").trim().toLowerCase();
            return role === "manager" ? "manager" : "customer";
          },
        },
      },
      // Admins can deactivate an account from the dashboard. Every new account
      // starts active, and "input: false" keeps the browser from changing it.
      active: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Runs right before a new sign-in session is saved. Returning/throwing
        // here stops deactivated accounts from signing in again.
        before: async (session) => {
          const user = await findAccountForSession(session.userId);

          if (user && (user.active === false || user.disabled === true)) {
            throw new APIError("FORBIDDEN", {
              message:
                "This account has been deactivated. Please contact an administrator.",
            });
          }
        },
      },
    },
  },
});

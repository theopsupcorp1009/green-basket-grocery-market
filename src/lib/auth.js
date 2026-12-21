import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URL);
const db = client.db('greenbasket-database');

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: { 
    enabled: true, 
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
    },
  },
});
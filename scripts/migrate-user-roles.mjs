// Converts one previous account-level role to the new workspace role name.
// Run with: npm run migrate-user-roles -- person@example.com
import connectDB from "../src/lib/db.js";
import User from "../src/models/User.js";
import mongoose from "mongoose";

try {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email)
    throw new Error(
      "Provide the account email: npm run migrate-user-roles -- person@example.com",
    );
  await connectDB();
  const result = await User.updateOne(
    { email, role: { $in: ["buyer", "user", null] } },
    { $set: { role: "owner" } },
  );
  console.log(`Updated ${result.modifiedCount} user account role to owner.`);
} finally {
  await mongoose.disconnect();
}

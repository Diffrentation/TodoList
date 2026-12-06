import crypto from "node:crypto";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Task from "@/models/Task";
import { createScheduledDueReminders } from "@/lib/collaboration";
import { errorHandler } from "@/lib/middleware/errorHandler";

function hasValidCronSecret(req) {
  const secret = process.env.CRON_SECRET;
  const supplied = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!secret || !supplied) return false;
  const expectedBuffer = Buffer.from(secret);
  const suppliedBuffer = Buffer.from(supplied);
  return expectedBuffer.length === suppliedBuffer.length && crypto.timingSafeEqual(expectedBuffer, suppliedBuffer);
}

// Designed for a trusted scheduler (for example, Vercel Cron). It is never
// exposed to normal signed-in users and refuses requests until CRON_SECRET is
// configured in the deployment environment.
export async function GET(req) {
  try {
    if (!process.env.CRON_SECRET) {
      return NextResponse.json({ success: false, message: "Due-reminder scheduler is not configured." }, { status: 503 });
    }
    if (!hasValidCronSecret(req)) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const now = new Date();
    const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const until = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tasks = await Task.find({
      dueDate: { $gte: from, $lte: until },
      status: { $ne: "completed" },
      "assignees.0": { $exists: true },
      archivedAt: null,
    }).select("_id title dueDate status assignees").lean();

    await createScheduledDueReminders(tasks);
    return NextResponse.json({ success: true, checkedTasks: tasks.length });
  } catch (error) {
    return errorHandler(error);
  }
}

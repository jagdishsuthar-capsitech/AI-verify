import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { notificationPreferences } from "../db/schema.js";

const defaultPreferences = {
  applicationUpdates: true,
  documentAlerts: true,
  complianceAlerts: true,
  riskAlerts: true,
  emailNotifications: true,
  theme: "system",
};

// Get notification preferences
export const getNotificationPreferences = async (req, res) => {
  try {
    let [preferences] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, req.user.id))
      .limit(1);

    if (!preferences) {
      [preferences] = await db
        .insert(notificationPreferences)
        .values({
          userId: req.user.id,
        })
        .returning();
    }

    return res.status(200).json({
      success: true,
      preferences,
    });
  } catch (error) {
    console.error("Get notification preferences error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notification preferences",
    });
  }
};

// Update notification preferences
export const updateNotificationPreferences = async (req, res) => {
  try {
    const allowedFields = [
      "applicationUpdates",
      "documentAlerts",
      "complianceAlerts",
      "riskAlerts",
      "emailNotifications",
      "theme",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === "theme") {
          if (!["light", "dark", "system"].includes(req.body[field])) {
            return res.status(400).json({
              success: false,
              message: "Theme must be light, dark, or system",
            });
          }
        } else if (typeof req.body[field] !== "boolean") {
          return res.status(400).json({
            success: false,
            message: `${field} must be true or false`,
          });
        }

        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid preference is required",
      });
    }

    const [existing] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, req.user.id))
      .limit(1);

    let preferences;

    if (existing) {
      [preferences] = await db
        .update(notificationPreferences)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(eq(notificationPreferences.userId, req.user.id))
        .returning();
    } else {
      [preferences] = await db
        .insert(notificationPreferences)
        .values({
          userId: req.user.id,
          ...defaultPreferences,
          ...updates,
        })
        .returning();
    }

    return res.status(200).json({
      success: true,
      message: "Notification preferences updated successfully",
      preferences,
    });
  } catch (error) {
    console.error("Update notification preferences error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification preferences",
    });
  }
};


import { count, desc } from "drizzle-orm";
import { db } from "../db/index.js";
import { applications } from "../db/schema.js";

export const getDashboardStats = async (req, res) => {
  try {
    // Total applications
    const [totalResult] = await db
      .select({ total: count() })
      .from(applications);

    // Applications grouped by status
    const statusBreakdown = await db
      .select({
        status: applications.status,
        total: count(),
      })
      .from(applications)
      .groupBy(applications.status);

    // Applications grouped by risk tier
    const riskBreakdown = await db
      .select({
        riskTier: applications.riskTier,
        total: count(),
      })
      .from(applications)
      .groupBy(applications.riskTier);

    // Five most recent applications
    const recentApplications = await db
      .select({
        id: applications.id,
        caseNumber: applications.caseNumber,
        applicantName: applications.applicantName,
        applicantType: applications.applicantType,
        status: applications.status,
        riskTier: applications.riskTier,
        trustScore: applications.trustScore,
        submittedAt: applications.submittedAt,
      })
      .from(applications)
      .orderBy(desc(applications.submittedAt))
      .limit(5);

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully",
      stats: {
        totalApplications: totalResult.total,
        statusBreakdown,
        riskBreakdown,
      },
      recentApplications,
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard data",
    });
  }
};


export const getDashboardAnalytics = async (req, res) => {
  try {
    // Fetch all applications
    const allApplications = await db
      .select({
        id: applications.id,
        caseNumber: applications.caseNumber,
        applicantName: applications.applicantName,
        status: applications.status,
        riskTier: applications.riskTier,
        trustScore: applications.trustScore,
        submittedAt: applications.submittedAt,
      })
      .from(applications);

    const totalApplications = allApplications.length;

    // Average trust score (exclude applications without a score)
    const scoredApplications = allApplications.filter(
      (app) => app.trustScore !== null && app.trustScore !== undefined
    );

    const averageTrustScore =
      scoredApplications.length > 0
        ? Math.round(
            scoredApplications.reduce(
              (total, app) => total + Number(app.trustScore),
              0
            ) / scoredApplications.length
          )
        : 0;

    // Risk distribution
    const riskDistribution = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
    };

    allApplications.forEach((app) => {
      if (Object.hasOwn(riskDistribution, app.riskTier)) {
        riskDistribution[app.riskTier]++;
      }
    });

    // Application status distribution
    const statusDistribution = {};

    allApplications.forEach((app) => {
      const status = app.status || "UNKNOWN";
      statusDistribution[status] =
        (statusDistribution[status] || 0) + 1;
    });

    // Applications requiring attention
    const attentionApplications = allApplications.filter(
      (app) =>
        app.riskTier === "HIGH" ||
        app.status === "PENDING_REVIEW"
    );

    // Latest applications
    const recentApplications = [...allApplications]
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() -
          new Date(a.submittedAt).getTime()
      )
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      analytics: {
        totalApplications,
        averageTrustScore,
        scoredApplications: scoredApplications.length,
        riskDistribution,
        statusDistribution,
        attentionCount: attentionApplications.length,
        attentionApplications,
        recentApplications,
      },
    });
  } catch (error) {
    console.error("Dashboard analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard analytics",
    });
  }
};


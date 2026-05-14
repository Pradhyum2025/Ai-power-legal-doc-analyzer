import Document from "../models/document.js";
import ChatSession from "../models/chat_session.js";

function normalizeMessages(messages) {
  if (!messages) return [];
  if (Array.isArray(messages)) return messages;
  return [messages];
}

function lastNonSystemMessage(messages) {
  const list = normalizeMessages(messages);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i].role !== "system") return list[i];
  }
  return null;
}

function lastMessageSnippet(messages) {
  const m = lastNonSystemMessage(messages);
  if (!m?.content) return null;
  const text = String(m.content).trim();
  if (!text) return null;
  return text.length > 90 ? `${text.slice(0, 87)}...` : text;
}

function chatBadge(session) {
  if (session.mode === "compare") {
    return { label: "Compare", variant: "tertiary" };
  }
  const hasDocs = Array.isArray(session.docIds) && session.docIds.length > 0;
  if (hasDocs) {
    return { label: "Single", variant: "primary" };
  }
  return { label: "General", variant: "neutral" };
}

function chatRowIcon(session) {
  if (session.mode === "compare") {
    return { icon: "compare_arrows", wrap: "rounded-full bg-surface-variant text-on-surface-variant" };
  }
  const hasDocs = session.docIds && session.docIds.length > 0;
  if (hasDocs) {
    return { icon: "forum", wrap: "rounded-full bg-primary-container text-primary" };
  }
  return { icon: "explore", wrap: "rounded-full bg-surface-variant text-on-surface-variant" };
}

function riskDotsFromSummary(riskSummary = {}) {
  const h = riskSummary.high || 0;
  const med = riskSummary.medium || 0;
  const low = riskSummary.low || 0;
  return [
    h > 0 ? "error" : med > 0 ? "tertiary" : "outline",
    med > 0 ? "tertiary" : low > 0 ? "tertiary" : "outline",
    low > 0 ? "tertiary" : "outline",
  ];
}

export const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    const [recentDocs, sessions, docStats] = await Promise.all([
      Document.find({ user_id: userId }).sort({ updatedAt: -1 }).limit(12).lean(),
      ChatSession.find({ userId }).sort({ updatedAt: -1 }).limit(12).lean(),
      Document.find({ user_id: userId }).select("riskSummary status").lean(),
    ]);

    const totalDocuments = docStats.length;
    const activeChats = await ChatSession.countDocuments({ userId });
    const highRiskClauses = docStats.reduce(
      (sum, d) => sum + (d.riskSummary?.high || 0),
      0
    );

    const recentDocuments = recentDocs.map((d) => ({
      id: d._id.toString(),
      filename: d.filename,
      status: d.status,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      riskSummary: d.riskSummary || { high: 0, medium: 0, low: 0, none: 0 },
      riskDots: riskDotsFromSummary(d.riskSummary),
    }));

    const recentChats = sessions.map((s) => {
      const preview = lastMessageSnippet(s.messages);
      const badge = chatBadge(s);
      const { icon, wrap } = chatRowIcon(s);
      return {
        id: s._id.toString(),
        title: s.title?.trim() || "New conversation",
        lastMessagePreview: preview,
        mode: s.mode,
        badgeLabel: badge.label,
        badgeVariant: badge.variant,
        updatedAt: s.updatedAt,
        icon,
        iconWrapClass: wrap,
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalDocuments,
        activeChats,
        highRiskClauses,
      },
      recentDocuments,
      recentChats,
      user: {
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
      },
    });
  } catch (error) {
    console.error("getDashboard:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load dashboard",
    });
  }
};

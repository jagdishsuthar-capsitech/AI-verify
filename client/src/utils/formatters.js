export const getStatusBadgeClass = (status) => {
  if (["APPROVED", "VERIFIED", "PASS", "MATCH", "LOW"].includes(status)) {
    return "bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20";
  }

  if (["REJECTED", "FAIL", "MISMATCH", "HIGH", "CRITICAL"].includes(status)) {
    return "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20";
  }

  if (
    [
      "WARNING",
      "NEEDS_REVIEW",
      "PENDING_REVIEW",
      "PENDING",
      "MEDIUM",
    ].includes(status)
  ) {
    return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border border-yellow-500/20";
  }

  return "bg-(--app-card) text-(--app-muted) border border-(--app-border)";
};

export const formatLabel = (value) => {
  if (!value) return "N/A";
  return String(value).replaceAll("_", " ");
};

export const formatCurrencyUsd = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatFileSize = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

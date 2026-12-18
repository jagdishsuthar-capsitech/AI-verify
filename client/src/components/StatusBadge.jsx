import { formatLabel, getStatusBadgeClass } from "../utils/formatters.js";

function StatusBadge({ status, className = "" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(status)} ${className}`}
    >
      {formatLabel(status)}
    </span>
  );
}

export default StatusBadge;

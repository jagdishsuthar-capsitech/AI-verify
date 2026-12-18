import { useEffect, useState } from "react";
import { Download, Loader2, X, FileWarning } from "lucide-react";

import api from "../services/api.js";

function DocumentPreviewModal({ document, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!document) return;

    let active = true;
    let createdUrl = null;

    const loadFile = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(`/documents/file/${document.id}`, {
          responseType: "blob",
        });

        if (!active) return;

        createdUrl = URL.createObjectURL(response.data);
        setBlobUrl(createdUrl);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load document preview.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFile();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [document]);

  if (!document) return null;

  const isPdf = document.mimeType === "application/pdf";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-(--app-border) bg-(--app-surface) shadow-2xl">
        <div className="flex items-center justify-between border-b border-(--app-border) px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold">
              {document.fileName}
            </h3>
            <p className="text-xs text-(--app-muted)">
              {document.docType} · {document.mimeType}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {blobUrl && (
              <a
                href={blobUrl}
                download={document.fileName}
                className="flex items-center gap-1.5 rounded-lg border border-(--app-border) px-3 py-2 text-xs font-medium text-(--app-text) transition hover:bg-(--app-card)"
              >
                <Download size={15} />
                Download
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-(--app-muted) transition hover:bg-(--app-card) hover:text-(--app-text)"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-(--app-bg) p-4">
          {loading ? (
            <div className="flex items-center gap-2 text-blue-500">
              <Loader2 className="animate-spin" size={22} />
              <span>Loading document preview...</span>
            </div>
          ) : error ? (
            <div className="text-center text-red-500">
              <FileWarning size={36} className="mx-auto mb-2" />
              <p className="text-sm">{error}</p>
            </div>
          ) : isPdf ? (
            <iframe
              src={blobUrl}
              title={document.fileName}
              className="h-full w-full rounded-lg border border-(--app-border)"
            />
          ) : (
            <img
              src={blobUrl}
              alt={document.fileName}
              className="max-h-full max-w-full rounded-lg object-contain shadow-lg"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default DocumentPreviewModal;

import React, { useRef, useState } from "react";
import { Upload, FileText, Trash2, BookOpen, Loader2 } from "lucide-react";
import styles from "./RagDocuments.module.css";

const INITIAL_FILES = [
  {
    id: "1",
    name: "introduction-to-javascript-part-i",
    fileName: "introduction-to-javascript-part-i.pdf",
    status: "READY",
  },
  {
    id: "2",
    name: "introduction-to-node-modules",
    fileName: "introduction-to-node-modules.pdf",
    status: "READY",
  },
];

export default function RagDocuments() {
  const [files, setFiles] = useState(INITIAL_FILES);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Accepted format: PDF only.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    if (!selectedFile) return;

    setIsUploading(true);
    const cleanName = selectedFile.name.replace(/\.pdf$/i, "");
    const tempId = String(Date.now());

    const newItem = {
      id: tempId,
      name: cleanName,
      fileName: selectedFile.name,
      status: "PROCESSING",
    };

    setFiles((prev) => [newItem, ...prev]);

    try {
      await new Promise((resolve) => setTimeout(resolve, 900));

      setFiles((prev) =>
        prev.map((item) =>
          item.id === tempId ? { ...item, status: "READY" } : item
        )
      );
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setFiles((prev) =>
        prev.map((item) =>
          item.id === tempId ? { ...item, status: "FAILED" } : item
        )
      );
      setError("Upload or processing failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    setFiles((prev) => prev.filter((item) => item.id !== id));
    if (selectedDoc?.id === id) {
      setSelectedDoc(null);
    }
  };

  const getBadgeClass = (status) => {
    if (status === "READY") return `${styles.badge} ${styles.badgeReady}`;
    if (status === "FAILED") return `${styles.badge} ${styles.badgeFailed}`;
    return `${styles.badge} ${styles.badgeProcessing}`;
  };

  return (
    <div className={styles.page}>
      <section className={styles.banner}>
        <p className={styles.eyebrow}>KNOWLEDGE BASE</p>
        <h1 className={styles.title}>Private PDF library</h1>
        <p className={styles.description}>
          Upload study or reference PDFs to your own workspace. Each file is
          indexed for semantic search and optional AI answers that cite passages
          from that document only.
        </p>
      </section>

      <div className={styles.workspace}>
        <section className={styles.panel}>
          <div>
            <h2 className={styles.panelHeading}>Library</h2>
            <p className={styles.panelSubtext}>
              Add PDFs here. Processing runs once per upload.
            </p>
          </div>

          <form onSubmit={handleUpload} className={styles.uploadBox}>
            <p className={styles.uploadHint}>
              Accepted format: PDF. Maximum file size is enforced by the server.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className={styles.hiddenInput}
            />

            <div className={styles.buttonRow}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={styles.chooseBtn}
              >
                <FileText size={14} />
                <span>Choose file</span>
              </button>

              <button
                type="submit"
                disabled={!selectedFile || isUploading}
                className={styles.uploadBtn}
              >
                {isUploading ? (
                  <Loader2 size={14} className={styles.spin} />
                ) : (
                  <Upload size={14} />
                )}
                <span>Upload</span>
              </button>
            </div>

            <p className={styles.fileStatusText}>
              {selectedFile ? selectedFile.name : "No file selected"}
            </p>

            {error && <p className={styles.errorText}>{error}</p>}
          </form>

          <div className={styles.fileList}>
            {files.map((doc) => {
              const isSelected = selectedDoc?.id === doc.id;
              const isReady = doc.status === "READY";
              return (
                <div
                  key={doc.id}
                  onClick={() => isReady && setSelectedDoc(doc)}
                  className={`${styles.fileCard} ${
                    isReady ? styles.fileCardClickable : ""
                  } ${isSelected ? styles.fileCardSelected : ""}`}
                >
                  <div className={styles.fileMeta}>
                    <p className={styles.fileName}>{doc.name}</p>
                    <span className={getBadgeClass(doc.status)}>
                      {doc.status}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDelete(doc.id, e)}
                    aria-label={`Delete ${doc.name}`}
                    className={styles.deleteBtn}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className={`${styles.panel} ${styles.readerPanel}`}>
          {selectedDoc ? (
            <div className={styles.activeReader}>
              <div className={styles.activeReaderHeader}>
                <div className={styles.activeReaderTitleWrap}>
                  <BookOpen size={16} color="#ea580c" />
                  <h3 className={styles.activeReaderTitle}>
                    {selectedDoc.name}
                  </h3>
                </div>
                <span className={`${styles.badge} ${styles.badgeReady}`}>
                  {selectedDoc.status}
                </span>
              </div>
              <p className={styles.activeReaderBody}>
                Document selected for semantic search and grounded Q&amp;A.
                Connect your search &amp; answer endpoint here to query{" "}
                <strong>{selectedDoc.fileName}</strong>.
              </p>
            </div>
          ) : (
            <div className={styles.emptyReader}>
              <p className={styles.emptyReaderText}>
                Choose a document from the library to open the reader, run
                semantic search over its text, and ask AI-assisted answers
                grounded in that file.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

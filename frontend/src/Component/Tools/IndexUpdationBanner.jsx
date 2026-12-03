import React from "react";

/**
 * Floating "Indexes Updating..." progress/status banner matching WinForms Index Updation overlay.
 */
export default function IndexUpdationBanner({ state, onClose }) {
  if (!state) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2400,
      }}
    >
      <div
        style={{
          minWidth: 270,
          background: "#38c6ff",
          border: "2px outset #8ee0ff",
          padding: "10px 18px",
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          color: "#000",
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span>↻</span>
          <span>{state.running ? "Indexes Updating..." : state.message}</span>
        </div>
        {!state.running && (
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "2px 14px",
              fontSize: 12,
              cursor: "pointer",
              background: "#f4f2ec",
              border: "1px solid #666",
            }}
          >
            OK
          </button>
        )}
      </div>
    </div>
  );
}

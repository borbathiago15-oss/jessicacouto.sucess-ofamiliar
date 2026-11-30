import { ImageResponse } from "next/og";

// Imagem da prévia de compartilhamento (WhatsApp, LinkedIn), nas cores da marca.
export const alt = "JC | Sucessão de Sucesso · Jéssica Couto";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ImagemDeCompartilhamento() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#0f3b2e",
        color: "#f8f5ee",
      }}
    >
      <div style={{ display: "flex", fontSize: 30, letterSpacing: 6, color: "#eadcc9" }}>
        JÉSSICA COUTO
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", width: 120, height: 3, background: "#c8a565" }} />
        <div style={{ display: "flex", marginTop: 36, fontSize: 104, lineHeight: 1.05 }}>
          Sucessão de Sucesso
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 36, color: "#c8a565" }}>
          Sucessão em empresas familiares
        </div>
      </div>
    </div>,
    size,
  );
}

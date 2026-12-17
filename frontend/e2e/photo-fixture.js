// PNG polos 80 × 60, tanpa mengambil foto atau akun sungguhan.
const base64 =
  "iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAIAAAB+RarbAAAAYklEQVR4nO3PQQ0AIBDAMIRhge/5l4IMktFkAtZ1Zn/Ven4ADAwMDAwM/E3A9YDrAdcDrgdcD7gecD3gesD1gOsB1wOuB1wPuB5wPeB6wPWA6wHXA64HXA+4HnA94HrAE+8CJZhWMdC8SRkAAAAASUVORK5CYII=";

export const itemPhoto = {
  name: "tas-uji.png",
  mimeType: "image/png",
  buffer: Buffer.from(base64, "base64"),
};

export function reportParts(report) {
  return {
    laporan: {
      name: "laporan.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(report)),
    },
    foto: itemPhoto,
  };
}

import { qrcodegen } from './qrcodegen';

// Renderiza um texto (ex: Pix copia e cola) como QR Code em PNG (data URL),
// usando o gerador autônomo do Nayuki — sem dependências externas.
export function qrToDataURL(text: string, sizePx = 220, margin = 2): string {
  const qr = qrcodegen.QrCode.encodeText(text, qrcodegen.QrCode.Ecc.MEDIUM);
  const count = qr.size + margin * 2;
  const scale = Math.max(1, Math.floor(sizePx / count));
  const dim = count * scale;

  const canvas = document.createElement('canvas');
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = '#000000';
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) {
        ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
      }
    }
  }
  return canvas.toDataURL('image/png');
}

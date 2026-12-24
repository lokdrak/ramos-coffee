import { appConfig } from '../config/app-config.js';

export function formatMoney(amount) {
  return `S/ ${Number(amount || 0).toFixed(2)}`;
}

export function buildOrderMessage({
  items,
  mode,
  customerName,
  customerPhone = '',
  paymentMethod,
  generalNotes,
  deliveryZone,
  deliveryFee = 0,
  deliveryKm = null,
  deliveryMapsLink = ''
}) {
  const subtotalProducts = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const isDelivery = mode === 'delivery';
  const hasDetectedZone = Boolean(isDelivery && deliveryZone && deliveryKm !== null && Number.isFinite(Number(deliveryKm)));
  const confirmFeeOnWa = Boolean(isDelivery && (!hasDetectedZone || deliveryZone?.confirmOnWa));
  const appliedFee = isDelivery && !confirmFeeOnWa ? Number(deliveryFee || 0) : 0;
  const grandTotal = subtotalProducts + appliedFee;

  const modeHeader = isDelivery ? 'Delivery directo' : 'Para llevar / Recojo en local';

  const lines = [
    `*Pedido ${appConfig.businessName}*`,
    `Modalidad: ${modeHeader}`
  ];

  if (customerName) lines.push(`Cliente: ${customerName.trim()}`);
  if (isDelivery && customerPhone && customerPhone.trim()) {
    lines.push(`Celular (motorizado): ${customerPhone.trim()}`);
  }
  if (isDelivery) {
    if (hasDetectedZone && deliveryZone) {
      lines.push(`Zona de envío: ${deliveryZone.label}`);
      lines.push(`Distancia aprox.: ${Number(deliveryKm).toFixed(1)} km (GPS)`);
    } else {
      lines.push('Zona de envío: Por confirmar según ubicación en WhatsApp');
    }
  }
  if (isDelivery && deliveryMapsLink) lines.push(`Ubicación GPS: ${deliveryMapsLink}`);
  if (paymentMethod) lines.push(`Medio de pago: ${paymentMethod}`);

  lines.push('', '*Detalle del pedido:*');
  items.forEach((item) => {
    const subtotal = formatMoney(item.unitPrice * item.qty);
    lines.push(`• ${item.qty}x ${item.name} — ${subtotal}`);
    if (item.selectedLabels && item.selectedLabels.length) {
      lines.push(`  (${item.selectedLabels.join(', ')})`);
    }
    if (item.note) {
      lines.push(`  Nota: ${item.note}`);
    }
  });

  if (generalNotes && generalNotes.trim()) {
    lines.push('', `Observación: ${generalNotes.trim()}`);
  }

  if (isDelivery) {
    lines.push(
      '',
      `Subtotal productos: ${formatMoney(subtotalProducts)}`,
      `Delivery: ${confirmFeeOnWa ? 'A confirmar según ubicación' : formatMoney(appliedFee)}`,
      `*Total estimado: ${formatMoney(grandTotal)}${confirmFeeOnWa ? ' + envío' : ''}*`,
      '',
      '📍 *Ubicación para el envío:* A continuación te comparto mi ubicación actual por WhatsApp.'
    );
  } else {
    lines.push('', `*Total estimado: ${formatMoney(subtotalProducts)}*`);
  }
  return lines.join('\n');
}

export function buildWhatsappUrl(message) {
  const phone = String(appConfig.whatsappPhone || '').replace(/\D/g, '');
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

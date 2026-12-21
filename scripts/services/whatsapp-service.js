import { appConfig } from '../config/app-config.js';

export function formatMoney(amount) {
  return `S/ ${Number(amount || 0).toFixed(2)}`;
}

export function buildOrderMessage({
  items,
  mode,
  tableNumber,
  customerName,
  address,
  paymentMethod,
  isReadingMember,
  generalNotes,
  deliveryZone,
  deliveryFee = 0,
  deliveryKm = null,
  deliveryMapsLink = ''
}) {
  const subtotalProducts = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const isDelivery = mode === 'delivery';
  const confirmFeeOnWa = Boolean(isDelivery && deliveryZone?.confirmOnWa);
  const appliedFee = isDelivery && !confirmFeeOnWa ? Number(deliveryFee || 0) : 0;
  const grandTotal = subtotalProducts + appliedFee;

  const modeHeader =
    mode === 'mesa'
      ? `Mesa #${tableNumber || 1} (Consumo en local)`
      : isDelivery
        ? 'Delivery directo'
        : 'Recojo en local';

  const lines = [
    `*Pedido ${appConfig.businessName}*`,
    `Modalidad: ${modeHeader}`
  ];

  if (customerName) lines.push(`Cliente: ${customerName.trim()}`);
  if (isDelivery && deliveryZone) {
    lines.push(`Zona de envío: ${deliveryZone.label}`);
    if (deliveryKm !== null && Number.isFinite(Number(deliveryKm))) {
      lines.push(`Distancia aprox.: ${Number(deliveryKm).toFixed(1)} km (GPS)`);
    }
  }
  if (isDelivery && address) lines.push(`Dirección: ${address.trim()}`);
  if (isDelivery && deliveryMapsLink) lines.push(`Ubicación GPS: ${deliveryMapsLink}`);
  if (paymentMethod) lines.push(`Medio de pago: ${paymentMethod}`);
  if (isReadingMember) lines.push(`Descuento: Miembro Club de Lectura (${appConfig.loyalty.readingClubDiscount} OFF a validar en caja)`);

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
      `Delivery: ${confirmFeeOnWa ? 'A confirmar según dirección' : formatMoney(appliedFee)}`,
      `*Total estimado: ${formatMoney(grandTotal)}${confirmFeeOnWa ? ' + envío' : ''}*`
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

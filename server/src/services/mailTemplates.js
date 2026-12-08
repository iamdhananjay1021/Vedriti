const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const rupees = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const websiteUrl = () => (process.env.WEBSITE_URL || 'https://vedrit.in').replace(/[/]+$/, '');

const row = ([label, value], strong) =>
  `<tr><td style="padding:6px 0;color:#6B5A50;font-size:14px">${escapeHtml(label)}</td><td align="right" style="padding:6px 0;font-size:14px;${strong ? 'font-weight:bold;' : ''}color:#24130B">${escapeHtml(value)}</td></tr>`;

const render = ({ subject, heading, lines = [], rows = [], total, note, button }) => ({
  subject,
  html: `<!doctype html><html><body style="margin:0;background:#FFF6F2;font-family:Arial,Helvetica,sans-serif;color:#24130B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:18px;border:1px solid #F6DDD3"><tr><td style="padding:28px 24px">
<div style="font-size:22px;font-weight:bold">Ved<span style="color:#F4593F">Rit</span></div>
<h1 style="font-size:20px;margin:20px 0 8px">${escapeHtml(heading)}</h1>
${lines.map((line) => `<p style="margin:0 0 8px;color:#4A3A32;font-size:14px;line-height:21px">${escapeHtml(line)}</p>`).join('')}
${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;border-top:1px solid #F6DDD3;padding-top:8px">${rows.map((r) => row(r)).join('')}${total ? row(total, true) : ''}</table>` : ''}
${note ? `<p style="margin:14px 0 0;color:#4A3A32;font-size:13px;line-height:20px">${escapeHtml(note)}</p>` : ''}
${button ? `<a href="${escapeHtml(button.url)}" style="display:inline-block;margin-top:20px;background:#E4572E;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:999px">${escapeHtml(button.label)}</a>` : ''}
</td></tr></table></td></tr></table></body></html>`,
  text: [heading, ...lines, ...rows.map(([l, v]) => `${l}: ${v}`), total ? `${total[0]}: ${total[1]}` : '', note, button ? `${button.label}: ${button.url}` : '']
    .filter(Boolean)
    .join('\n'),
});

const ORDER_EVENTS = {
  PLACED: { subject: 'Order placed', heading: 'Your order is placed' },
  CONFIRMED: { subject: 'Order confirmed', heading: 'Your order is confirmed' },
  SHIPPED: { subject: 'Order shipped', heading: 'Your order is on the way' },
  DELIVERED: { subject: 'Order delivered', heading: 'Your order was delivered' },
  CANCELLED: { subject: 'Order cancelled', heading: 'Your order was cancelled' },
};

const paymentLine = (order) => {
  if (order.paymentStatus === 'PAID') return order.status === 'CANCELLED' ? 'Your refund will be processed to the original payment method.' : 'Payment received.';
  if (order.paymentMethod === 'COD' && order.status !== 'CANCELLED') return `Pay ${rupees(order.totalAmount)} at delivery.`;
  return '';
};

export const orderEmail = (order, event) => {
  const meta = ORDER_EVENTS[event];
  const shipment = event === 'SHIPPED' && order.trackingNumber ? `${order.courierPartner || 'Courier'} tracking number: ${order.trackingNumber}` : '';
  const reason = event === 'CANCELLED' ? order.cancelReason : '';
  return render({
    subject: `${meta.subject} • #${order.orderId}`,
    heading: meta.heading,
    lines: [`Order #${order.orderId}`, shipment, reason, paymentLine(order)].filter(Boolean),
    rows: [
      ...order.items.map((i) => [`${i.name} × ${i.quantity}`, rupees(i.totalPrice)]),
      ['Delivery', order.deliveryCharge ? rupees(order.deliveryCharge) : 'Free'],
    ],
    total: ['Total', rupees(order.totalAmount)],
    note: `${order.name}, ${order.address}, ${order.city}, ${order.state} - ${order.pinCode}`,
    button: { label: 'Track order', url: `${websiteUrl()}/orders/view?id=${encodeURIComponent(order.orderId)}` },
  });
};

export const receiptEmail = ({ title, amount, paymentId }) =>
  render({
    subject: `Payment received • ${title}`,
    heading: 'Payment received',
    rows: [['For', title], ...(paymentId ? [['Payment ID', paymentId]] : [])],
    total: ['Amount', rupees(amount)],
  });

export const refundEmail = ({ title, amount, refundId }) =>
  render({
    subject: `Refund processed • ${title}`,
    heading: 'Your refund is processed',
    lines: ['It usually reaches your account in 5 to 7 working days.'],
    rows: [['For', title], ...(refundId ? [['Refund ID', refundId]] : [])],
    total: ['Refunded', rupees(amount)],
  });

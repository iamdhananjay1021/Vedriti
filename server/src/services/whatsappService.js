const settings = () => ({
  token: process.env.WHATSAPP_TOKEN || '',
  phoneId: process.env.WHATSAPP_PHONE_ID || '',
  template: process.env.WHATSAPP_TEMPLATE || '',
  language: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en',
  url: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v21.0',
});

export const isWhatsAppConfigured = () => {
  const { token, phoneId, template } = settings();
  return Boolean(token && phoneId && template);
};

export const sendWhatsAppTemplate = async (phone, variables) => {
  const { token, phoneId, template, language, url } = settings();
  const res = await fetch(`${url}/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone.replace(/\D/g, ''),
      type: 'template',
      template: {
        name: template,
        language: { code: language },
        components: [{ type: 'body', parameters: variables.map((text) => ({ type: 'text', text })) }],
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `WhatsApp error ${res.status}`);
  }
};

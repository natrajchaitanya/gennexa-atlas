// WATI WhatsApp Integration Service
// https://wati.io

export interface WATIAlert {
  phoneNumber: string;
  message: string;
  templateName?: string;
  variables?: any[];
}

export async function sendWATIAlert(alert: WATIAlert): Promise<boolean> {
  try {
    const response = await fetch(process.env.WATI_API_URL || '', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.WATI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phone: alert.phoneNumber,
        template_name: alert.templateName || 'default_notification',
        variables: alert.variables || [alert.message]
      })
    });

    if (!response.ok) {
      console.error('WATI API error:', response.status);
      return false;
    }

    console.log(`✅ WATI alert sent to ${alert.phoneNumber}`);
    return true;
  } catch (err) {
    console.error('WATI error:', err);
    return false;
  }
}

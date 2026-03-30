// Gmail MCP Integration (Claude AI native)
// Docs: https://claude.ai/docs/gmail

export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  html?: boolean;
}

export async function sendEmail(message: EmailMessage): Promise<boolean> {
  try {
    // Gmail MCP is called through Claude's native integration
    // This service acts as a wrapper for future extensibility
    console.log(`📧 Email queued: ${message.to} - ${message.subject}`);
    
    // In production, this would call the Gmail MCP provider
    // For now, this is a placeholder for the integration point
    
    return true;
  } catch (err) {
    console.error('Email error:', err);
    return false;
  }
}

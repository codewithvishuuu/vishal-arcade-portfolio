export class ContactError extends Error {
  constructor(message, { status = 0, offline = false, fields = null } = {}) {
    super(message);
    this.status = status;
    this.offline = offline;
    this.fields = fields;
  }
}

/** Send a contact message to the configured endpoint (DEV mock inbox locally). */
export async function sendContactMessage(payload) {
  let response;
  try {
    response = await fetch("/api/contact", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ContactError("The message service isn’t reachable. Check your connection and try again.", { status: 503, offline: false });
  }
  // A SPA fallback answers unknown routes with HTML and status 200, so the
  // content type decides whether a real API responded.
  const json = (response.headers.get("content-type") || "").includes("application/json");
  const data = json ? await response.json().catch(() => ({})) : {};
  if (!json) {
    throw new ContactError("Email delivery isn’t connected in this build, so nothing was sent. Use a public channel below instead.", { status: 503, offline: true });
  }
  if (!response.ok) {
    throw new ContactError(data.error || `Could not send the message (${response.status}).`, {
      status: response.status,
      offline: data.code === "contact_unavailable",
      fields: data.fields || null,
    });
  }
  return data;
}

/**
 * Centralized booking + support integration configuration.
 *
 * Live activation is enabled for both providers. Set `live: false` on either
 * entry to return that component to its built-in local mock preview.
 */
const integrations = {
  booking: {
    provider: "cal.com",
    url: "https://cal.com/vishal-kumar-pflzhz/30min",
    live: true,
    layout: "month_view",
    mock: {
      note: "Calendar preview only — live booking is currently disabled.",
    },
  },
  coffee: {
    provider: "buymeacoffee.com",
    url: "https://buymeacoffee.com/vvishuuu",
    live: true,
    mock: {
      title: "Buy me a coffee",
      note: "Support page preview only — live payments are currently disabled.",
      hint: "No payment is collected here and buymeacoffee.com is not opened.",
      badge: "Preview · payments disabled",
    },
  },
};

export default integrations;

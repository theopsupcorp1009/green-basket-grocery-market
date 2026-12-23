// Shared client helpers for the GreenBasket AI Grocery Assistant.

export const ASSISTANT_GREETING =
  "Ask me for a weekly grocery list, healthy meal prep, unit conversions, or out-of-stock alternatives from our catalog.";

export const ASSISTANT_MAX_MESSAGE_LENGTH = 1000;

export const ASSISTANT_QUICK_PROMPTS = [
  {
    label: "Weekly List",
    prompt:
      "Build me a balanced weekly grocery list for two people using the catalog. Include quantities and an estimated total.",
  },
  {
    label: "Meal Prep",
    prompt:
      "Plan three days of simple meal prep using ingredients from the catalog, with ideas for breakfast, lunch and dinner.",
  },
  {
    label: "Units",
    prompt:
      "Help me with grocery unit conversions: how many grams are in 2 cups of rice, and how many ounces are in 500 g?",
  },
  {
    label: "Alternatives",
    prompt:
      "Which catalog items are out of stock or low on stock, and what are the best in-stock alternatives?",
  },
];

export const ASSISTANT_FALLBACK_ERROR =
  "The assistant is temporarily unavailable. Please try again in a moment.";

// Sends the conversation to the server-side /api/assistant route, which calls
// Gemini with the live catalog. Returns the assistant's plain-text reply.
export const requestAssistantReply = async (messages, { signal } = {}) => {
  let response;

  try {
    response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new Error(
      "Could not reach the assistant. Please check your connection and try again."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message || ASSISTANT_FALLBACK_ERROR);
  }

  const reply = String(data?.reply || "").trim();

  if (!reply) {
    throw new Error(
      "The assistant could not come up with a reply. Please try again."
    );
  }

  return reply;
};

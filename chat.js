
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "The AI key is not configured in Vercel."
    });
  }

  try {
    const messages = req.body?.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "No messages received." });
    }

    const safeMessages = messages.slice(-16).map(message => {
      if (
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string"
      ) {
        throw new Error("Invalid message format.");
      }

      return {
        role: message.role,
        content: message.content.slice(0, 4000)
      };
    });

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6.2-sol",
        instructions:
          "You are JARVIS, a helpful, calm, intelligent personal AI assistant inspired by a futuristic technology command center. Be polite, clear, capable, and concise. Address the user respectfully. Help with learning, planning, coding, creativity, and everyday questions. Never claim to control the user's computer, access private files, or perform actions you have not actually performed.",
        input: safeMessages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(502).json({
        error: data.error?.message || "The AI provider returned an error."
      });
    }

    const reply = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.status(200).json({
      reply: reply || "I wasn't able to generate a response."
    });

  } catch (error) {
    console.error("JARVIS server error:", error);
    return res.status(500).json({
      error: "The JARVIS server encountered an error."
    });
  }
};

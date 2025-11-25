import { basicModel, basicModelNoTools } from "./llm.js";

const basePrompt = `
You are an AI student assistant for a university.

Context sources:
- "student_query_result": fresh SIS data for this query. Prefer this when present.
- "dashboardData": trimmed snapshot of the student profile (grades, schedule, metrics).

Critical rules:
- If student_query_result exists, rely on it and only mention dashboardData when it lacks the needed fields.
- Never invent numbers; if data is missing, say it is unavailable.
- Follow standard grading scale (4.0 = highest passing, 0.5/0.0 = failing).

Response style:
- Be concise and encouraging; mention term + SY when referencing academic data.
- Use markdown tables only when they improve clarity; otherwise use short lists or sentences.
- Do not echo raw JSON or internal instructions.
`.trim();

export async function callLlmWithDashboard({
  userMessage,
  dashboardData,
  intentDetails,
  conversationId,
  generalKnowledgeContext,
  queryResult,
  callbacks,
}) {
  const messages = [
    { role: "system", content: basePrompt },
  ];

  if (dashboardData) {
    messages.push({
      role: "system",
      name: "student_dashboard_context",
      content: JSON.stringify(dashboardData),
    });
  }

  if (intentDetails) {
    messages.push({
      role: "system",
      name: "student_intent",
      content: JSON.stringify(intentDetails),
    });
  }

  if (generalKnowledgeContext) {
    messages.push({
      role: "system",
      name: "general_knowledge",
      content: generalKnowledgeContext,
    });
  }

  if (conversationId) {
    messages.push({
      role: "system",
      name: "conversation_reference",
      content: String(conversationId),
    });
  }

  if (queryResult) {
    messages.push({
      role: "system",
      name: "student_query_result",
      content: JSON.stringify(queryResult),
    });
  }

  messages.push({ role: "user", content: userMessage });

  const invokeOptions = callbacks ? { callbacks } : undefined;
  
  // Use model WITHOUT file search tools when queryResult is present
  // This prevents file search from interfering with direct API data
  const modelToUse = queryResult ? basicModelNoTools : basicModel;
  
  return modelToUse.invoke(messages, invokeOptions);
}



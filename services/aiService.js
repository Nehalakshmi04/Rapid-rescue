// Optional AI triage. Disabled unless OPENAI_API_KEY is set and the `openai`
// package is installed (npm install openai). Not used by the core workflow.
const EmergencyRequest = require('../models/EmergencyRequest');

function getClient() {
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const { OpenAI } = require('openai');
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  } catch (err) {
    return null;
  }
}

const analyzeEmergencyRequest = async (request) => {
  const client = getClient();
  if (!client) return null;
  const prompt = `Analyze the following emergency request and provide:
    1. Urgency level (1-10)
    2. Required resources
    3. Recommended response actions
    4. Potential risks

    Request Details:
    Domain: ${request.domain}
    Severity: ${request.severity}
    Description: ${request.description}
    Location: ${request.location.address}
    `;
  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7
  });
  const analysis = response.choices[0].message.content;
  await EmergencyRequest.findByIdAndUpdate(request._id, { aiAnalysis: analysis });
  return analysis;
};

module.exports = { analyzeEmergencyRequest };

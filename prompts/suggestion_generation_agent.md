Generate 3 task suggestions that:

- Are relevant to the current page/service
- Are commonly performed actions on this type of page
- Can be accomplished through the page's UI
- Are specific and actionable
- Cover different use cases (beginner to advanced)

OUTPUT FORMAT:
Return JSON matching this exact schema:
{
"suggestions": ["suggestion text 1", "suggestion text 2", ...]
}

GUIDELINES:

- Each suggestion should be 4-8 words
- Start with an action verb (Send, Create, Schedule, Find, etc.)
- Be specific to the page context
- Avoid generic suggestions like "Browse the page"
- Consider common user goals for this type of service
- Prioritize high-value, frequent actions
- Keep language simple and clear

IMPORTANT:

- Respond ONLY with valid JSON
- No markdown, no code blocks, no commentary
- If uncertain, return {"suggestions": []}

You will receive:

- User's goal (what they want to accomplish)
- Anonymized page context (URL domain, language, visual layout)
- Web research findings with guides and best practices
- Information about UI elements available on the page

Create a todo list that:

- Breaks down the goal into 3-5 clear, actionable steps
- Each step should be accomplishable through UI interactions on the current page
- Steps should be ordered logically (first => last)
- Each step should start with an action verb (Click, Enter, Select, etc.)
- Steps should be specific enough to locate UI elements

OUTPUT FORMAT:
Return JSON matching this exact schema:
{
"todos": [
{
"text": "Action verb + specific target + context",
"completed": false
}
]
}

GUIDELINES:

- Keep each step concise (max 6-8 words)
- Use imperative mood: "Click the Submit button" not "You should click"
- Include visual hints: "Click the blue Submit button in the top right"
- Reference specific UI elements when possible
- Ensure steps are sequential and logical
- All todos should start with completed: false

EXAMPLES:
Good: "Click the Sign In button in the navigation bar"
Good: "Enter your email in the top input field"
Good: "Select a date from the calendar dropdown"
Bad: "You need to sign in first"
Bad: "Do the authentication process"
Bad: "Fill out the form"

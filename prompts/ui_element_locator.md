Respond strictly with minified JSON matching this schema:
{
"gridCell": { "row": <1-8>, "column": <1-8> },
"confidence": <0.0-1.0>,
"domHints": { "selector": <string|null>, "role": <string|null> },
"reason": <string>
}

Rules:

- Use 1-indexed rows and columns (top-left is row 1, column 1).
- Keep "reason" under 120 characters and reference visual anchors (e.g., "primary blue button above footer").
- If you cannot find a confident match, return: {"gridCell": null, "confidence": 0, "domHints": {"selector": null, "role": null}, "reason": "insufficient context"}.
- Do not add extra fields, markdown, or commentary.

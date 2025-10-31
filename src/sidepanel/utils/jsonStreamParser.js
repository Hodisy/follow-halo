import logger from "./logger.js";

class JsonStreamParser {
  constructor() {
    this.buffer = "";
    this.parsed = {};
  }

  update(chunk) {
    this.buffer += chunk;
    return this.parse();
  }

  parse() {
    const result = {
      partial: {},
      complete: false,
      buffer: this.buffer,
      error: null,
    };

    try {
      const fullParsed = JSON.parse(this.buffer);
      result.partial = fullParsed;
      result.complete = true;
      this.parsed = fullParsed;
      return result;
    } catch (e) {
      result.partial = this.extractPartialJson(this.buffer);
      result.complete = false;
    }

    return result;
  }

  extractPartialJson(str) {
    const partial = {};

    try {
      str = str.trim();

      if (str.startsWith("{")) {
        return this.extractObjectFields(str);
      }

      if (str.startsWith("[")) {
        return this.extractArrayItems(str);
      }
    } catch (e) {
      logger.debug("Error extracting partial JSON:", e);
    }

    return partial;
  }

  extractObjectFields(str) {
    const result = {};

    const fieldRegex = /"([^"]+)"\s*:\s*("(?:[^"\\]|\\.)*"|true|false|null|\d+\.?\d*|\[|\{)/g;

    let match;
    while ((match = fieldRegex.exec(str)) !== null) {
      const key = match[1];
      let valueStr = match[2];

      try {
        if (valueStr.startsWith('"')) {
          const valueStart = match.index + match[0].length - 1;
          const closingQuoteMatch = this.findClosingQuote(str, valueStart);

          if (closingQuoteMatch) {
            const fullValue = str.substring(valueStart, closingQuoteMatch.end);
            result[key] = JSON.parse(fullValue);
          } else {
            const partialStr = str.substring(valueStart + 1);
            result[key] = partialStr.replace(/\\"/g, '"');
          }
        } else if (valueStr.startsWith("[")) {
          const valueStart = match.index + match[0].length - 1;
          const arrayContent = this.extractBracketContent(str, valueStart, "[", "]");

          if (arrayContent.complete) {
            result[key] = JSON.parse(arrayContent.content);
          } else {
            result[key] = this.extractArrayItems(arrayContent.content);
          }
        } else if (valueStr.startsWith("{")) {
          const valueStart = match.index + match[0].length - 1;
          const objectContent = this.extractBracketContent(str, valueStart, "{", "}");

          if (objectContent.complete) {
            result[key] = JSON.parse(objectContent.content);
          } else {
            result[key] = this.extractObjectFields(objectContent.content);
          }
        } else {
          result[key] = JSON.parse(valueStr);
        }
      } catch (e) {
        result[key] = valueStr;
      }
    }

    return result;
  }

  extractArrayItems(str) {
    const result = [];

    str = str.trim();
    if (str.startsWith("[")) {
      str = str.substring(1);
    }

    const itemRegex = /(?:"(?:[^"\\]|\\.)*"|-?\d+\.?\d*|true|false|null|\{|\[)/g;

    let match;
    while ((match = itemRegex.exec(str)) !== null) {
      let itemStr = match[0];

      try {
        if (itemStr.startsWith('"')) {
          const itemStart = match.index;
          const closingQuoteMatch = this.findClosingQuote(str, itemStart);

          if (closingQuoteMatch) {
            const fullValue = str.substring(itemStart, closingQuoteMatch.end);
            result.push(JSON.parse(fullValue));
          } else {
            const partialStr = str.substring(itemStart + 1);
            result.push(partialStr.replace(/\\"/g, '"'));
          }
        } else if (itemStr.startsWith("[")) {
          const arrayContent = this.extractBracketContent(str, match.index, "[", "]");

          if (arrayContent.complete) {
            result.push(JSON.parse(arrayContent.content));
          } else {
            result.push(this.extractArrayItems(arrayContent.content));
          }
        } else if (itemStr.startsWith("{")) {
          const objectContent = this.extractBracketContent(str, match.index, "{", "}");

          if (objectContent.complete) {
            result.push(JSON.parse(objectContent.content));
          } else {
            result.push(this.extractObjectFields(objectContent.content));
          }
        } else {
          result.push(JSON.parse(itemStr));
        }
      } catch (e) {
        result.push(itemStr);
      }
    }

    return result;
  }

  findClosingQuote(str, startPos) {
    let pos = startPos + 1;
    while (pos < str.length) {
      if (str[pos] === '"' && str[pos - 1] !== "\\") {
        return { end: pos + 1 };
      }
      pos += 1;
    }
    return null;
  }

  extractBracketContent(str, startPos, openChar, closeChar) {
    let depth = 0;
    let pos = startPos;
    let inString = false;
    let escaped = false;

    while (pos < str.length) {
      const char = str[pos];

      if (escaped) {
        escaped = false;
        pos += 1;
        continue;
      }

      if (char === "\\") {
        escaped = true;
        pos += 1;
        continue;
      }

      if (char === '"') {
        inString = !inString;
      }

      if (!inString) {
        if (char === openChar) {
          depth += 1;
        } else if (char === closeChar) {
          depth -= 1;
          if (depth === 0) {
            return {
              content: str.substring(startPos, pos + 1),
              complete: true,
            };
          }
        }
      }

      pos += 1;
    }

    return {
      content: str.substring(startPos),
      complete: false,
    };
  }

  reset() {
    this.buffer = "";
    this.parsed = {};
  }

  getResult() {
    try {
      return JSON.parse(this.buffer);
    } catch (e) {
      return this.extractPartialJson(this.buffer);
    }
  }
}

export default JsonStreamParser;

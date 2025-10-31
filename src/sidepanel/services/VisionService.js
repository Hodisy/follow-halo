class VisionService {
  anonymizeUrl(url) {
    try {
      const urlObj = new URL(url);

      const pathSegments = urlObj.pathname.split("/").map((segment) => {
        if (this.looksLikeId(segment)) {
          return ":id";
        }
        return segment;
      });

      const params = new URLSearchParams(urlObj.search);
      const anonymizedParams = new URLSearchParams();

      const sensitiveParams = ["id", "code", "user", "token", "key", "session", "auth"];

      for (const [key, value] of params.entries()) {
        if (sensitiveParams.some((sp) => key.toLowerCase().includes(sp))) {
          anonymizedParams.set(key, "?params");
        } else {
          anonymizedParams.set(key, value);
        }
      }

      const anonymizedUrl = `${urlObj.protocol}//${urlObj.host}${pathSegments.join("/")}`;
      const queryString = anonymizedParams.toString();

      return queryString ? `${anonymizedUrl}?${queryString}` : anonymizedUrl;
    } catch (error) {
      logger.error("URL anonymization error", error);
      return url;
    }
  }

  looksLikeId(str) {
    if (!str || str.length === 0) return false;

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidPattern.test(str)) return true;

    if (/^\d+$/.test(str) && str.length > 3) return true;

    if (/^[A-Za-z0-9+/=-]{16,}$/.test(str)) return true;

    if (/^[0-9a-f]{8,}$/i.test(str)) return true;

    return false;
  }

  buildPageContext(url, language, screenshotSummary) {
    const anonymizedUrl = this.anonymizeUrl(url);

    return `Page Context:\n- URL: ${anonymizedUrl}\n- Language: ${language}\n- Visual Summary: ${screenshotSummary}`;
  }
}

export default new VisionService();

import logger from "../utils/logger";

export class CspDetection {
  static shouldUseFallback() {
    if (typeof WebAssembly === "undefined") {
      logger.debug("WebAssembly not supported, using fallback");
      return true;
    }

    try {
      const testWasm = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
      try {
        new WebAssembly.Module(testWasm);
      } catch (wasmError) {
        logger.debug("WebAssembly instantiation blocked by CSP, using fallback");
        return true;
      }

      const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
      if (meta) {
        const csp = meta.getAttribute("content");
        if (csp && !csp.includes("wasm-unsafe-eval") && !csp.includes("unsafe-eval")) {
          logger.debug("Strict CSP detected in meta tag, using fallback");
          return true;
        }
      }
      const strictCSPHosts = ["github.com", "github.dev", "facebook.com", "fb.com", "instagram.com", "meta.com"];

      if (strictCSPHosts.some((host) => window.location.hostname.includes(host))) {
        logger.debug("Known strict CSP host detected, using fallback");
        return true;
      }

      const suspiciousPatterns = [/bank/i, /secure/i, /login/i, /auth/i, /payment/i];

      const urlString = window.location.href;
      if (suspiciousPatterns.some((pattern) => pattern.test(urlString))) {
        logger.debug("Detected security-sensitive URL pattern, using fallback");
        return true;
      }
    } catch (error) {
      logger.debug("CSP detection failed, will try loading Rive");
    }

    return false;
  }
}

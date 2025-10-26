class Logger {
  constructor(prefix = "", options = {}) {
    this.prefix = prefix;
    this.enabled = {
      debug: options.debug ?? true,
      warn: options.warn ?? true,
      error: options.error ?? true,
    };
  }

  debug(...args) {
    if (this.enabled.debug) {
      console.log(`$[🌀 Halo DEBUG]`, ...args);
    }
  }

  warn(...args) {
    if (this.enabled.warn) {
      console.warn(`$[⚠️ Halo WARN]`, ...args);
    }
  }

  error(...args) {
    if (this.enabled.error) {
      console.error(`$[❌ Halo ERROR]`, ...args);
    }
  }
}

const logger = new Logger("", {
  debug: false,
  warn: true,
  error: true,
});

export default logger;

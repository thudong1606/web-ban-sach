function requestLogger() {
  return (req, res, next) => {
    if (process.env.HTTP_LOGGING !== 'true') return next();

    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      if (res.statusCode >= 400 || durationMs >= 1000) {
        console.log(`${res.statusCode} ${req.method} ${req.originalUrl} ${durationMs.toFixed(0)}ms`);
      }
    });
    next();
  };
}

module.exports = requestLogger;

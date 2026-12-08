module.exports = function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[API] ${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
};

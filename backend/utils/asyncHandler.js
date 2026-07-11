// Wraps an async route handler so rejected promises reach Express's error
// middleware instead of crashing the process or needing a try/catch per route.
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

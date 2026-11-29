// server/middleware/notFound.js

// 404 handler for unrecognised API routes
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

export default notFound;

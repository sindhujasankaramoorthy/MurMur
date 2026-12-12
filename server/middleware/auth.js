// server/middleware/auth.js
import jwt from "jsonwebtoken";

/**
 * Protect middleware — attaches req.userId when a valid Bearer token is present.
 * Rejects with 401 if the token is missing, malformed, or expired.
 */
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Not authorised. Please log in."
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.tokenIssuedAt = decoded.iat || null;
    next();
  } catch (err) {
    // Pass JWT errors to the centralized errorHandler
    next(err);
  }
};

export default protect;

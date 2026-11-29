// server/utils/response.js
// Helpers that keep JSON response shapes consistent across controllers.

export const ok = (res, data = {}, message = "Success") =>
  res.status(200).json({ success: true, message, data });

export const created = (res, data = {}, message = "Created") =>
  res.status(201).json({ success: true, message, data });

export const fail = (res, message = "Bad request", statusCode = 400) =>
  res.status(statusCode).json({ success: false, message });

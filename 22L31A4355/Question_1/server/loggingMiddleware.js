const axios = require('axios');

const loggingMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    method: req.method,
    url: req.url,
    ip: req.ip,
    headers: req.headers,
  };

  // Log to console for debugging
  console.log(`[${timestamp}] ${req.method} ${req.url}`);

  // Send log to external endpoint
  axios
    .post('http://20.244.56.144/evaluation-service/logs', logData, {
      headers: {
        'Content-Type': 'application/json',
      },
    })
    .then((response) => {
      console.log(`[${timestamp}] Log sent successfully: ${response.status}`);
    })
    .catch((error) => {
      console.error(`[${timestamp}] Failed to send log: ${error.message}`);
    });

  // Log response headers after the response is sent
  const originalSend = res.send;
  res.send = function (body) {
    console.log(`[${timestamp}] Response Headers:`, res.getHeaders());
    return originalSend.call(this, body);
  };

  next();
};

module.exports = loggingMiddleware;
const express = require('express')

// createApp builds and configures the Express application.
// Keeping this separate from server.js makes the routes easier to test.
function createApp() {
  const app = express()

  // Express cannot read JSON request bodies until this middleware is added.
  app.use(express.json())

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  return app
}

module.exports = createApp

const createApp = require('./app')

// Use the hosting environment's port when provided, otherwise use 3001 locally.
const port = process.env.PORT || 3001

// Creating the app here keeps network startup separate from route configuration.
createApp().listen(port, () => {
  console.log(`Branching Out API listening on http://localhost:${port}`)
})

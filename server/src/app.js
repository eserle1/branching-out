const express = require('express')
const createProfileRepository = require('./data/profileRepository')
const { createProfileService, ProfileValidationError } = require('./services/profileService')

// createApp builds and configures the Express application.
// Keeping this separate from server.js makes the routes easier to test.
function createApp({
  profileRepository = createProfileRepository(),
} = {}) {
  const app = express()
  const profileService = createProfileService(profileRepository)

  // Express cannot read JSON request bodies until this middleware is added.
  app.use(express.json())

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  // GET returns public profiles with private email addresses removed.
  app.get('/api/profiles', async (_request, response, next) => {
    try {
      response.json(await profileService.listProfiles())
    } catch (error) {
      next(error)
    }
  })

  // POST validates request data, creates an ID, and saves the new profile.
  app.post('/api/profiles', async (request, response, next) => {
    try {
      const profile = await profileService.createProfile(request.body)
      response.status(201).json(profile)
    } catch (error) {
      if (error instanceof ProfileValidationError) {
        response.status(error.statusCode).json({ error: error.message })
        return
      }

      next(error)
    }
  })

  // PUT replaces editable profile fields while preserving the profile ID and creation date.
  app.put('/api/profiles/:profileId', async (request, response, next) => {
    try {
      const profile = await profileService.updateProfile(
        request.params.profileId,
        request.body,
      )
      response.json(profile)
    } catch (error) {
      if (error instanceof ProfileValidationError) {
        response.status(error.statusCode).json({ error: error.message })
        return
      }

      next(error)
    }
  })

  // Unexpected server errors receive a consistent JSON response.
  app.use((error, _request, response, _next) => {
    console.error(error)
    response.status(500).json({ error: 'An unexpected server error occurred.' })
  })

  return app
}

module.exports = createApp

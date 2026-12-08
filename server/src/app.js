const express = require('express')
const createProfileRepository = require('./data/profileRepository')
const createInterestRepository = require('./data/interestRepository')
const createMatchRepository = require('./data/matchRepository')
const { createProfileService, ProfileValidationError } = require('./services/profileService')
const { createInteractionService, InteractionError } = require('./services/interactionService')

// createApp builds and configures the Express application.
// Keeping this separate from server.js makes the routes easier to test.
function createApp({
  profileRepository = createProfileRepository(),
  interestRepository = createInterestRepository(),
  matchRepository = createMatchRepository(),
} = {}) {
  const app = express()
  const profileService = createProfileService(profileRepository)
  const interactionService = createInteractionService({
    profileRepository,
    interestRepository,
    matchRepository,
  })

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

  // GET lists all profiles that this profile has sent a Star to.
  app.get('/api/profiles/:profileId/stars', async (request, response, next) => {
    try {
      response.json(await interactionService.listStars(request.params.profileId))
    } catch (error) {
      if (error instanceof InteractionError) {
        response.status(error.statusCode).json({ error: error.message })
        return
      }

      next(error)
    }
  })

  // GET lists matches for a profile.
  app.get('/api/profiles/:profileId/matches', async (request, response, next) => {
    try {
      response.json(await interactionService.listMatches(request.params.profileId))
    } catch (error) {
      if (error instanceof InteractionError) {
        response.status(error.statusCode).json({ error: error.message })
        return
      }

      next(error)
    }
  })

  // GET reveals a matched profile's email; non-matches receive 403.
  app.get('/api/profiles/:profileId/contact', async (request, response, next) => {
    try {
      response.json(await interactionService.revealContactEmail(
        request.params.profileId,
        request.query.viewerId,
      ))
    } catch (error) {
      if (error instanceof InteractionError) {
        response.status(error.statusCode).json({ error: error.message })
        return
      }

      next(error)
    }
  })

  // POST sends a Star from one profile to another and creates a match if reciprocal.
  app.post('/api/profiles/:targetUserId/stars', async (request, response, next) => {
    try {
      const result = await interactionService.starProfile(
        request.body?.fromUserId,
        request.params.targetUserId,
      )
      response.status(result.alreadyStarred ? 200 : 201).json(result)
    } catch (error) {
      if (error instanceof InteractionError) {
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

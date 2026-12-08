const { randomUUID } = require('node:crypto')

// InteractionError represents invalid matching requests or missing profiles.
class InteractionError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
  }
}

function createInteractionService({ profileRepository, interestRepository, matchRepository }) {
  async function requireProfile(profileId) {
    const profile = await profileRepository.findById(profileId)
    if (!profile) {
      throw new InteractionError('Profile not found.', 404)
    }
    return profile
  }

  async function listStars(profileId) {
    await requireProfile(profileId)
    return interestRepository.findOutgoing(profileId)
  }

  async function listMatches(profileId) {
    await requireProfile(profileId)
    return matchRepository.findForUser(profileId)
  }

  async function revealContactEmail(targetUserId, viewerUserId) {
    if (typeof viewerUserId !== 'string' || !viewerUserId.trim()) {
      throw new InteractionError('A viewer profile is required.')
    }

    if (targetUserId === viewerUserId) {
      throw new InteractionError('Contact details are revealed to matched profiles.')
    }

    const [targetProfile] = await Promise.all([
      requireProfile(targetUserId),
      requireProfile(viewerUserId),
    ])

    const match = await matchRepository.findBetween(targetUserId, viewerUserId)
    if (!match) {
      throw new InteractionError('Contact details are available after a match.', 403)
    }

    return { profileId: targetProfile.id, email: targetProfile.email }
  }

  async function starProfile(fromUser, toUser) {
    if (typeof fromUser !== 'string' || !fromUser.trim() || typeof toUser !== 'string' || !toUser.trim()) {
      throw new InteractionError('A source and target profile are required.')
    }

    if (fromUser === toUser) {
      throw new InteractionError('You cannot star your own profile.')
    }

    await Promise.all([requireProfile(fromUser), requireProfile(toUser)])

    const existingInterest = await interestRepository.findBetween(fromUser, toUser)
    const interest = existingInterest || await interestRepository.create({
      fromUser,
      toUser,
      createdAt: new Date().toISOString(),
    })

    const reciprocalInterest = await interestRepository.findBetween(toUser, fromUser)
    let match = null

    if (reciprocalInterest) {
      const [userA, userB] = [fromUser, toUser].sort()
      match = await matchRepository.create({
        id: randomUUID(),
        userA,
        userB,
        createdAt: new Date().toISOString(),
      })
    }

    return { interest, alreadyStarred: Boolean(existingInterest), match }
  }

  return { listStars, listMatches, revealContactEmail, starProfile }
}

module.exports = { createInteractionService, InteractionError }

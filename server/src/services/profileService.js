const { randomUUID } = require('node:crypto')

// This error represents invalid profile input submitted by the client.
class ProfileValidationError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
  }
}

// The service validates data and coordinates profile operations with the repository.
function createProfileService(profileRepository) {
  function validateProfileInput(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new ProfileValidationError('A profile object is required.')
    }

    // Trim user input and normalise the email so spacing/capitalisation is consistent.
    const name = typeof input.name === 'string' ? input.name.trim() : ''
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
    const location = typeof input.location === 'string' ? input.location.trim() : ''
    const language = typeof input.language === 'string' ? input.language.trim() : ''
    const bio = typeof input.bio === 'string' ? input.bio.trim() : ''

    if (!name || !email || !location || !language) {
      throw new ProfileValidationError(
        'Name, email, location and favourite language are required.',
      )
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ProfileValidationError('Enter a valid email address.')
    }

    if (bio.length > 240) {
      throw new ProfileValidationError('Bio must be 240 characters or fewer.')
    }

    return { name, email, location, language, bio }
  }

  async function listProfiles() {
    const profiles = await profileRepository.findAll()

    // Email is private: public profile lists must remove it before responding.
    return profiles.map(({ email, ...profile }) => profile)
  }

  async function createProfile(input) {
    const profileDetails = validateProfileInput(input)

    // randomUUID creates a unique ID without requiring database configuration.
    return profileRepository.create({
      id: randomUUID(),
      ...profileDetails,
      createdAt: new Date().toISOString(),
    })
  }

  async function updateProfile(profileId, input) {
    const existingProfile = await profileRepository.findById(profileId)

    if (!existingProfile) {
      throw new ProfileValidationError('Profile not found.', 404)
    }

    // Preserve immutable values such as ID and creation date while replacing form fields.
    return profileRepository.update({
      ...existingProfile,
      ...validateProfileInput(input),
    })
  }

  return { listProfiles, createProfile, updateProfile }
}

module.exports = { createProfileService, ProfileValidationError }

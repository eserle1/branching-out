const {
  createProfileService,
} = require('../src/services/profileService')

describe('profile service', () => {
  test('rejects an invalid email address without saving the profile', async () => {
    const profileRepository = {
      create: jest.fn(),
    }

    const profileService = createProfileService(profileRepository)

    await expect(
      profileService.createProfile({
        name: 'Taylor Chen',
        email: 'not-an-email',
        location: 'Manchester',
        language: 'JavaScript',
      }),
    ).rejects.toThrow('Enter a valid email address.')

    expect(profileRepository.create).not.toHaveBeenCalled()
  })
})
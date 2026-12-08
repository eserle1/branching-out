const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const request = require('supertest')

const createApp = require('../src/app')
const createProfileRepository = require('../src/data/profileRepository')

const validProfile = {
  name: 'Taylor Chen',
  email: 'taylor@example.test',
  location: 'Manchester',
  language: 'JavaScript',
}

// Tests use a temporary JSON file so real profiles are never changed.
describe('profile routes', () => {
  let temporaryDirectory
  let app

  beforeEach(async () => {
    temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'branching-out-'))

    const repository = createProfileRepository(
      path.join(temporaryDirectory, 'profiles.json'),
    )

    app = createApp({ profileRepository: repository })
  })

  afterEach(async () => {
    // Clean up the isolated test data after every test.
    await fs.rm(temporaryDirectory, { recursive: true, force: true })
  })

  test('creates a profile and returns its saved data', async () => {
    const response = await request(app).post('/api/profiles').send({
      name: 'Taylor Chen',
      email: 'taylor@example.test',
      location: 'Manchester',
      language: 'JavaScript',
      bio: 'Frontend developer and coffee fan.',
    })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      name: 'Taylor Chen',
      email: 'taylor@example.test',
      location: 'Manchester',
      language: 'JavaScript',
      bio: 'Frontend developer and coffee fan.',
    })
    expect(response.body.id).toEqual(expect.any(String))
  })

  test('rejects a profile with missing required fields', async () => {
    const response = await request(app).post('/api/profiles').send({
      name: 'Taylor Chen',
      location: 'Manchester',
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe(
      'Name, email, location and favourite language are required.',
    )
  })

  test('rejects an invalid email address', async () => {
    const response = await request(app).post('/api/profiles').send({
      name: 'Taylor Chen',
      email: 'not-an-email',
      location: 'Manchester',
      language: 'JavaScript',
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Enter a valid email address.')
  })

  test('lists profiles without exposing email addresses', async () => {
    await request(app).post('/api/profiles').send({
      name: 'Taylor Chen',
      email: 'taylor@example.test',
      location: 'Manchester',
      language: 'JavaScript',
    })

    const response = await request(app).get('/api/profiles')

    expect(response.status).toBe(200)
    expect(response.body).toHaveLength(1)
    expect(response.body[0]).toMatchObject({
      name: 'Taylor Chen',
      location: 'Manchester',
      language: 'JavaScript',
    })
    expect(response.body[0].email).toBeUndefined()
  })

  test('updates an existing profile', async () => {
    const created = await request(app).post('/api/profiles').send({
      name: 'Taylor Chen',
      email: 'taylor@example.test',
      location: 'Manchester',
      language: 'JavaScript',
    })

    // This test is intentionally written before the PUT route exists.
    const updated = await request(app)
      .put(`/api/profiles/${created.body.id}`)
      .send({
        name: 'Taylor Chen',
        email: 'taylor.chen@example.test',
        location: 'Leeds',
        language: 'TypeScript',
        bio: 'Updated bio',
      })

    expect(updated.status).toBe(200)
    expect(updated.body).toMatchObject({
      email: 'taylor.chen@example.test',
      location: 'Leeds',
      language: 'TypeScript',
      bio: 'Updated bio',
    })
  })

  test('trims whitespace and lowercases the email', async () => {
    const response = await request(app).post('/api/profiles').send({
      ...validProfile,
      name: '  Taylor Chen  ',
      email: '  Taylor@Example.TEST ',
    })

    expect(response.status).toBe(201)
    expect(response.body.name).toBe('Taylor Chen')
    expect(response.body.email).toBe('taylor@example.test')
  })

  test('saves an empty bio when none is given', async () => {
    const response = await request(app).post('/api/profiles').send(validProfile)

    expect(response.status).toBe(201)
    expect(response.body.bio).toBe('')
  })

  test('accepts a bio of exactly 240 characters', async () => {
    const response = await request(app).post('/api/profiles').send({
      ...validProfile,
      bio: 'a'.repeat(240),
    })

    expect(response.status).toBe(201)
  })

  test('rejects a bio longer than 240 characters', async () => {
    const response = await request(app).post('/api/profiles').send({
      ...validProfile,
      bio: 'a'.repeat(241),
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Bio must be 240 characters or fewer.')
  })

  test('lists every profile that has been created', async () => {
    await request(app).post('/api/profiles').send(validProfile)
    await request(app).post('/api/profiles').send({ ...validProfile, name: 'Sam Doyle' })

    const response = await request(app).get('/api/profiles')

    expect(response.body.map((profile) => profile.name)).toEqual(['Taylor Chen', 'Sam Doyle'])
  })

  test('returns 404 when updating a profile that does not exist', async () => {
    const response = await request(app)
      .put('/api/profiles/missing-id')
      .send(validProfile)

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Profile not found.')
  })

  test('rejects an invalid update and leaves the profile unchanged', async () => {
    const created = await request(app).post('/api/profiles').send(validProfile)

    const response = await request(app)
      .put(`/api/profiles/${created.body.id}`)
      .send({ ...validProfile, email: 'not-an-email' })

    const list = await request(app).get('/api/profiles')

    expect(response.status).toBe(400)
    expect(list.body[0].location).toBe('Manchester')
  })

  test('keeps the id and creation date when updating', async () => {
    const created = await request(app).post('/api/profiles').send(validProfile)

    const updated = await request(app)
      .put(`/api/profiles/${created.body.id}`)
      .send({ ...validProfile, location: 'Leeds' })

    expect(updated.body.id).toBe(created.body.id)
    expect(updated.body.createdAt).toBe(created.body.createdAt)
  })
})

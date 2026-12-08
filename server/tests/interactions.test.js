const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const request = require('supertest')

const createApp = require('../src/app')
const createProfileRepository = require('../src/data/profileRepository')
const createInterestRepository = require('../src/data/interestRepository')
const createMatchRepository = require('../src/data/matchRepository')

// Matching tests use three sample profiles and temporary JSON storage.
const profiles = [
  { id: 'riley', name: 'Riley Patel', email: 'riley@example.test', location: 'Liverpool', language: 'TypeScript' },
  { id: 'olivia', name: 'Olivia Brooks', email: 'olivia@example.test', location: 'Manchester', language: 'Python' },
]

describe('star and match routes', () => {
  let temporaryDirectory
  let app

  beforeEach(async () => {
    temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'branching-out-matches-'))

    const profileFile = path.join(temporaryDirectory, 'profiles.json')
    const interestFile = path.join(temporaryDirectory, 'interests.json')
    const matchFile = path.join(temporaryDirectory, 'matches.json')

    await fs.writeFile(profileFile, JSON.stringify(profiles), 'utf8')
    await fs.writeFile(interestFile, '[]', 'utf8')
    await fs.writeFile(matchFile, '[]', 'utf8')

    app = createApp({
      profileRepository: createProfileRepository(profileFile),
      interestRepository: createInterestRepository(interestFile),
      matchRepository: createMatchRepository(matchFile),
    })
  })

  afterEach(async () => {
    await fs.rm(temporaryDirectory, { recursive: true, force: true })
  })

  test('rejects starring your own profile', async () => {
    const response = await request(app)
      .post('/api/profiles/riley/stars')
      .send({ fromUserId: 'riley' })

    expect(response.status).toBe(400)
  })

  test('creates a match after reciprocal stars', async () => {
    await request(app)
      .post('/api/profiles/riley/stars')
      .send({ fromUserId: 'olivia' })

    const response = await request(app)
      .post('/api/profiles/olivia/stars')
      .send({ fromUserId: 'riley' })

    expect(response.status).toBe(201)
    expect(response.body.match).toMatchObject({
      userA: 'olivia',
      userB: 'riley',
    })
  })

  test('does not reveal contact details before a match', async () => {
    const response = await request(app)
      .get('/api/profiles/riley/contact')
      .query({ viewerId: 'olivia' })

    expect(response.status).toBe(403)
  })

  test('reveals contact details after a match', async () => {
    await request(app).post('/api/profiles/riley/stars').send({ fromUserId: 'olivia' })
    await request(app).post('/api/profiles/olivia/stars').send({ fromUserId: 'riley' })

    const response = await request(app)
      .get('/api/profiles/riley/contact')
      .query({ viewerId: 'olivia' })

    expect(response.status).toBe(200)
    expect(response.body.email).toBe('riley@example.test')
  })

  test('repeated stars do not create duplicate matches', async () => {
    await request(app).post('/api/profiles/riley/stars').send({ fromUserId: 'olivia' })
    await request(app).post('/api/profiles/olivia/stars').send({ fromUserId: 'riley' })

    const repeated = await request(app)
      .post('/api/profiles/riley/stars')
      .send({ fromUserId: 'olivia' })

    const matches = await request(app).get('/api/profiles/riley/matches')

    expect(repeated.body.alreadyStarred).toBe(true)
    expect(matches.body).toHaveLength(1)
  })
})

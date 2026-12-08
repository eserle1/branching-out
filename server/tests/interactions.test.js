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
  { id: 'sam', name: 'Sam Doyle', email: 'sam@example.test', location: 'Leeds', language: 'Go' },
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

  // Helper: both profiles star each other, which creates a match.
  async function makeMatch(firstId, secondId) {
    await request(app).post(`/api/profiles/${secondId}/stars`).send({ fromUserId: firstId })
    await request(app).post(`/api/profiles/${firstId}/stars`).send({ fromUserId: secondId })
  }

  test('rejects a star with no sender', async () => {
    const response = await request(app).post('/api/profiles/riley/stars').send({})

    expect(response.status).toBe(400)
  })

  test('returns 404 when the starred profile does not exist', async () => {
    const response = await request(app)
      .post('/api/profiles/missing/stars')
      .send({ fromUserId: 'riley' })

    expect(response.status).toBe(404)
  })

  test('returns 404 when the sender does not exist', async () => {
    const response = await request(app)
      .post('/api/profiles/riley/stars')
      .send({ fromUserId: 'missing' })

    expect(response.status).toBe(404)
  })

  test('a one-way star does not create a match', async () => {
    const response = await request(app)
      .post('/api/profiles/riley/stars')
      .send({ fromUserId: 'olivia' })

    const matches = await request(app).get('/api/profiles/riley/matches')

    expect(response.status).toBe(201)
    expect(response.body.match).toBeNull()
    expect(matches.body).toEqual([])
  })

  test('lists only the stars a profile has sent', async () => {
    await request(app).post('/api/profiles/riley/stars').send({ fromUserId: 'olivia' })
    await request(app).post('/api/profiles/sam/stars').send({ fromUserId: 'olivia' })

    const sent = await request(app).get('/api/profiles/olivia/stars')
    const received = await request(app).get('/api/profiles/riley/stars')

    expect(sent.body.map((star) => star.toUser)).toEqual(['riley', 'sam'])
    expect(received.body).toEqual([])
  })

  test('returns 404 when listing stars for a missing profile', async () => {
    const response = await request(app).get('/api/profiles/missing/stars')

    expect(response.status).toBe(404)
  })

  test('lists a match for both matched profiles but not for others', async () => {
    await makeMatch('riley', 'olivia')

    const riley = await request(app).get('/api/profiles/riley/matches')
    const olivia = await request(app).get('/api/profiles/olivia/matches')
    const sam = await request(app).get('/api/profiles/sam/matches')

    expect(riley.body).toHaveLength(1)
    expect(olivia.body).toHaveLength(1)
    expect(sam.body).toEqual([])
  })

  test('returns 404 when listing matches for a missing profile', async () => {
    const response = await request(app).get('/api/profiles/missing/matches')

    expect(response.status).toBe(404)
  })

  test('requires a viewer to reveal contact details', async () => {
    const response = await request(app).get('/api/profiles/riley/contact')

    expect(response.status).toBe(400)
  })

  test('does not reveal your own contact details through the contact route', async () => {
    const response = await request(app)
      .get('/api/profiles/riley/contact')
      .query({ viewerId: 'riley' })

    expect(response.status).toBe(400)
  })

  test('returns 404 when revealing contact details for a missing profile', async () => {
    const response = await request(app)
      .get('/api/profiles/missing/contact')
      .query({ viewerId: 'riley' })

    expect(response.status).toBe(404)
  })

  test('reveals contact details in both directions after a match', async () => {
    await makeMatch('riley', 'olivia')

    const response = await request(app)
      .get('/api/profiles/olivia/contact')
      .query({ viewerId: 'riley' })

    expect(response.status).toBe(200)
    expect(response.body.email).toBe('olivia@example.test')
  })

  test('does not reveal contact details to a profile outside the match', async () => {
    await makeMatch('riley', 'olivia')

    const response = await request(app)
      .get('/api/profiles/riley/contact')
      .query({ viewerId: 'sam' })

    expect(response.status).toBe(403)
  })
})

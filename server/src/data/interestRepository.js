const fs = require('node:fs/promises')
const path = require('node:path')

// Interests record directed Stars: one profile sends a Star to another profile.
const defaultFilePath = path.join(__dirname, '../../data/interests.json')

function createInterestRepository(filePath = defaultFilePath) {
  async function findAll() {
    try {
      return JSON.parse(await fs.readFile(filePath, 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error

      await fs.mkdir(path.dirname(filePath), { recursive: true })
      await fs.writeFile(filePath, '[]\n', 'utf8')
      return []
    }
  }

  async function findBetween(fromUser, toUser) {
    const interests = await findAll()
    return interests.find((interest) => (
      interest.fromUser === fromUser && interest.toUser === toUser
    )) || null
  }

  async function findOutgoing(userId) {
    const interests = await findAll()
    return interests.filter((interest) => interest.fromUser === userId)
  }

  async function create(interest) {
    const existing = await findBetween(interest.fromUser, interest.toUser)
    if (existing) return existing

    const interests = await findAll()
    interests.push(interest)
    await fs.writeFile(filePath, `${JSON.stringify(interests, null, 2)}\n`, 'utf8')
    return interest
  }

  return { findAll, findBetween, findOutgoing, create }
}

module.exports = createInterestRepository

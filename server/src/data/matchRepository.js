const fs = require('node:fs/promises')
const path = require('node:path')

// Matches record reciprocal Stars between two profiles.
const defaultFilePath = path.join(__dirname, '../../data/matches.json')

function createMatchRepository(filePath = defaultFilePath) {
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

  async function findBetween(userA, userB) {
    const [firstUser, secondUser] = [userA, userB].sort()
    const matches = await findAll()
    return matches.find((match) => (
      match.userA === firstUser && match.userB === secondUser
    )) || null
  }

  async function findForUser(userId) {
    const matches = await findAll()
    return matches.filter((match) => (
      match.userA === userId || match.userB === userId
    ))
  }

  async function create(match) {
    const existing = await findBetween(match.userA, match.userB)
    if (existing) return existing

    const matches = await findAll()
    matches.push(match)
    await fs.writeFile(filePath, `${JSON.stringify(matches, null, 2)}\n`, 'utf8')
    return match
  }

  return { findAll, findBetween, findForUser, create }
}

module.exports = createMatchRepository

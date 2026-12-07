const fs = require('node:fs/promises')
const path = require('node:path')

// The repository owns all file access, keeping JSON storage details out of routes.
const defaultFilePath = path.join(__dirname, '../../data/profiles.json')

function createProfileRepository(filePath = defaultFilePath) {
  // findAll reads the complete profile array.
  // If the file has not been created yet, it creates an empty array first.
  async function findAll() {
    try {
      const contents = await fs.readFile(filePath, 'utf8')
      return JSON.parse(contents)
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error
      }

      await fs.mkdir(path.dirname(filePath), { recursive: true })
      await fs.writeFile(filePath, '[]\n', 'utf8')
      return []
    }
  }

  // findById searches the saved array for one profile with the requested ID.
  async function findById(id) {
    const profiles = await findAll()
    return profiles.find((profile) => profile.id === id) || null
  }

  // create appends one profile to the array and writes the complete array back to JSON.
  async function create(profile) {
    const profiles = await findAll()
    profiles.push(profile)
    await fs.writeFile(filePath, `${JSON.stringify(profiles, null, 2)}\n`, 'utf8')
    return profile
  }

  // update replaces an existing profile while preserving the other saved profiles.
  async function update(profile) {
    const profiles = await findAll()
    const profileIndex = profiles.findIndex(
      (savedProfile) => savedProfile.id === profile.id,
    )

    if (profileIndex === -1) {
      return null
    }

    profiles[profileIndex] = profile
    await fs.writeFile(filePath, `${JSON.stringify(profiles, null, 2)}\n`, 'utf8')
    return profile
  }

  return { findAll, findById, create, update }
}

module.exports = createProfileRepository

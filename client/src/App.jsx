import { useState } from 'react'
import './App.css'
import CreateProfile from './components/CreateProfile.jsx'

// Read the browser's saved profile once during React state initialization.
function readSavedProfile() {
  const savedProfile = window.localStorage.getItem('branching-out-profile')

  if (!savedProfile) return null

  try {
    return JSON.parse(savedProfile)
  } catch {
    // Invalid stored data is ignored and removed so it cannot break the form.
    window.localStorage.removeItem('branching-out-profile')
    return null
  }
}

function App() {
  // profile stores the saved profile returned by the API.
  // Its ID is required when the user submits an update instead of a new profile.
  const [profile, setProfile] = useState(readSavedProfile)

  // The form starts empty or populated with the restored saved profile.
  const [form, setForm] = useState(() => {
    const savedProfile = readSavedProfile()

    return {
      name: savedProfile?.name || '',
      email: savedProfile?.email || '',
      location: savedProfile?.location || '',
      language: savedProfile?.language || '',
      bio: savedProfile?.bio || '',
    }
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Controlled inputs call this handler whenever the user types or changes a value.
  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }))
  }

  // handleEditProfile copies saved values into the form for editing.
  function handleEditProfile() {
    if (!profile) return

    setForm({
      name: profile.name || '',
      email: profile.email || '',
      location: profile.location || '',
      language: profile.language || '',
      bio: profile.bio || '',
    })
    setMessage('')
    setError('')
  }

  // Submit chooses POST for creation and PUT for editing.
  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setMessage('')
    setError('')

    const isEditing = Boolean(profile?.id)

    try {
      const response = await fetch(
        isEditing ? `/api/profiles/${profile.id}` : '/api/profiles',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        },
      )

      // Read text first because an unavailable server or routing error may return no JSON body.
      const responseText = await response.text()
      let savedProfile = null

      if (responseText) {
        try {
          savedProfile = JSON.parse(responseText)
        } catch {
          throw new Error('The API returned an invalid response. Check that the server is running.')
        }
      }

      if (!response.ok) {
        // A refresh may leave localStorage holding an ID whose profile was deleted or reset.
        // When that happens, clear stale browser state and return to profile creation.
        if (response.status === 404) {
          setProfile(null)
          window.localStorage.removeItem('branching-out-profile')
          setForm({
            name: '',
            email: '',
            location: '',
            language: '',
            bio: '',
          })
        }

        throw new Error(savedProfile?.error || 'Could not save profile. Check that the API server is running.')
      }

      if (!savedProfile) {
        throw new Error('The API returned no profile data. Check that the API server is running.')
      }

      setProfile(savedProfile)
      window.localStorage.setItem(
        'branching-out-profile',
        JSON.stringify(savedProfile),
      )
      setMessage(
        isEditing
          ? `Profile updated for ${savedProfile.name}.`
          : `Profile created for ${savedProfile.name}.`,
      )
      setForm({
        name: savedProfile.name || '',
        email: savedProfile.email || '',
        location: savedProfile.location || '',
        language: savedProfile.language || '',
        bio: savedProfile.bio || '',
      })
    } catch (submissionError) {
      setError(submissionError.message || 'Could not connect to the API server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main>
      <CreateProfile
        form={form}
        profile={profile}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onEditProfile={handleEditProfile}
        message={message}
        error={error}
        isSubmitting={isSubmitting}
      />
    </main>
  )
}

export default App

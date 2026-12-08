import { useEffect, useState } from 'react'
import './App.css'
import BrowseProfiles from './components/BrowseProfiles.jsx'
import CreateProfile from './components/CreateProfile.jsx'
import MyProfile from './components/MyProfile.jsx'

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

  // activeView controls the README, create, account, and browse screens.
  const [activeView, setActiveView] = useState('home')
  const [profiles, setProfiles] = useState([])
  const [profilesLoading, setProfilesLoading] = useState(true)
  const [profilesError, setProfilesError] = useState('')

  // Matching state tracks which profiles the user has starred and which are matches.
  const [starredProfileIds, setStarredProfileIds] = useState([])
  const [matches, setMatches] = useState([])
  const [isLoadingInteractions, setIsLoadingInteractions] = useState(false)
  const [submittingStarFor, setSubmittingStarFor] = useState(null)
  const [interactionError, setInteractionError] = useState('')
  const [interactionNotice, setInteractionNotice] = useState('')
  const [revealedContactEmails, setRevealedContactEmails] = useState({})
  const [revealingContactFor, setRevealingContactFor] = useState(null)
  const [contactError, setContactError] = useState('')

  // Load public profiles once at startup; the API removes private email addresses.
  useEffect(() => {
    let cancelled = false

    async function loadProfiles() {
      try {
        const response = await fetch('/api/profiles')

        if (!response.ok) {
          throw new Error('Could not load profiles.')
        }

        const savedProfiles = await response.json()

        if (!cancelled) {
          setProfiles(savedProfiles)
          setProfilesError('')
        }
      } catch {
        if (!cancelled) {
          setProfilesError('Could not load profiles. Check that the API server is running.')
        }
      } finally {
        if (!cancelled) {
          setProfilesLoading(false)
        }
      }
    }

    loadProfiles()

    return () => {
      cancelled = true
    }
  }, [])

  // Once a profile exists, load its outgoing Stars and incoming matches.
  useEffect(() => {
    if (!profile?.id) return

    let cancelled = false

    async function loadInteractions() {
      setIsLoadingInteractions(true)

      try {
        const [starsResponse, matchesResponse] = await Promise.all([
          fetch(`/api/profiles/${profile.id}/stars`),
          fetch(`/api/profiles/${profile.id}/matches`),
        ])

        if (!starsResponse.ok || !matchesResponse.ok) {
          throw new Error('Could not load your Stars and matches.')
        }

        const [stars, savedMatches] = await Promise.all([
          starsResponse.json(),
          matchesResponse.json(),
        ])

        if (!cancelled) {
          setStarredProfileIds(stars.map((star) => star.toUser))
          setMatches(savedMatches)
          setInteractionError('')
        }
      } catch (loadError) {
        if (!cancelled) {
          setInteractionError(loadError.message)
        }
      } finally {
        if (!cancelled) {
          setIsLoadingInteractions(false)
        }
      }
    }

    loadInteractions()

    return () => {
      cancelled = true
    }
  }, [profile?.id])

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

      // Keep the browse list current without requiring a page refresh.
      const publicProfile = Object.fromEntries(
        Object.entries(savedProfile).filter(([key]) => key !== 'email'),
      )
      setProfiles((currentProfiles) => (
        isEditing
          ? currentProfiles.map((currentProfile) => (
              currentProfile.id === publicProfile.id ? publicProfile : currentProfile
            ))
          : [publicProfile, ...currentProfiles]
      ))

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

  // handleStarProfile sends a Star to another developer and updates match state.
  async function handleStarProfile(targetProfile) {
    if (!profile?.id) {
      setError('Create your profile before sending Stars.')
      setActiveView('create')
      return
    }

    setSubmittingStarFor(targetProfile.id)
    setInteractionError('')
    setInteractionNotice('')

    try {
      const response = await fetch(`/api/profiles/${targetProfile.id}/stars`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromUserId: profile.id }),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Could not send Star.')
      }

      setStarredProfileIds((currentIds) => (
        currentIds.includes(targetProfile.id) ? currentIds : [...currentIds, targetProfile.id]
      ))

      if (result.match) {
        setMatches((currentMatches) => (
          currentMatches.some((match) => match.id === result.match.id)
            ? currentMatches
            : [...currentMatches, result.match]
        ))
        setInteractionNotice(`It's a match with ${targetProfile.name}!`)
      } else {
        setInteractionNotice(`Star sent to ${targetProfile.name}.`)
      }
    } catch (starError) {
      setInteractionError(starError.message || 'Could not send Star.')
    } finally {
      setSubmittingStarFor(null)
    }
  }

  // handleRevealContact asks the server for an email only after profiles match.
  async function handleRevealContact(targetProfile) {
    setRevealingContactFor(targetProfile.id)

    try {
      const response = await fetch(
        `/api/profiles/${targetProfile.id}/contact?viewerId=${encodeURIComponent(profile.id)}`,
      )
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Could not reveal contact details.')
      }

      setRevealedContactEmails((currentEmails) => ({
        ...currentEmails,
        [targetProfile.id]: result.email,
      }))
    } catch (contactError) {
      setContactError(contactError.message)
    } finally {
      setRevealingContactFor(null)
    }
  }

  const matchedProfileIds = profile
    ? matches.map((match) => (
        match.userA === profile.id ? match.userB : match.userA
      ))
    : []

  return (
    <main>
      <nav aria-label="Main navigation">
        <button type="button" onClick={() => setActiveView('home')}>
          README
        </button>
        <button
          type="button"
          onClick={profile ? handleEditProfile : () => setActiveView('create')}
        >
          {profile ? 'Edit Profile' : 'Create Profile'}
        </button>
        <button type="button" onClick={() => setActiveView('browse')}>
          Browse Profiles
        </button>
        <button type="button" onClick={() => setActiveView('account')}>
          My Profile
        </button>
      </nav>

      {activeView === 'home' && (
        <section>
          <h1>Welcome to branching_out</h1>
          <p>Where developers find their perfect merge.</p>
          <button type="button" onClick={() => setActiveView('browse')}>
            Browse the repos
          </button>
        </section>
      )}

      {activeView === 'create' && (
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
      )}

      {activeView === 'browse' && (
        <BrowseProfiles
          profiles={profiles}
          profile={profile}
          currentProfileId={profile?.id}
          starredProfileIds={starredProfileIds}
          matchedProfileIds={matchedProfileIds}
          submittingStarFor={submittingStarFor}
          interactionError={interactionError}
          interactionNotice={interactionNotice}
          revealedContactEmails={revealedContactEmails}
          revealingContactFor={revealingContactFor}
          isLoading={profilesLoading || isLoadingInteractions}
          error={profilesError}
          onCreateProfile={() => setActiveView('create')}
          onStarProfile={handleStarProfile}
          onRevealContact={handleRevealContact}
        />
      )}
      {activeView === 'account' && (
        <MyProfile
          profile={profile}
          profiles={profiles}
          starredProfileIds={starredProfileIds}
          matches={matches}
          isLoadingMatches={isLoadingInteractions}
          matchesError={interactionError}
          revealedContactEmails={revealedContactEmails}
          revealingContactFor={revealingContactFor}
          contactError={contactError}
          onRevealContact={handleRevealContact}
          onEditProfile={profile ? handleEditProfile : () => setActiveView('create')}
          onCreateProfile={() => setActiveView('create')}
        />
      )}
    </main>
  )
}

export default App

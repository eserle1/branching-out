import { useState } from 'react'

// BrowseProfiles receives matching state from App and renders only public profile data.
function BrowseProfiles({
  profiles,
  profile,
  currentProfileId,
  starredProfileIds,
  matchedProfileIds,
  submittingStarFor,
  interactionError,
  interactionNotice,
  revealedContactEmails,
  revealingContactFor,
  isLoading,
  error,
  onCreateProfile,
  onStarProfile,
  onRevealContact,
}) {
  const [locationFilter, setLocationFilter] = useState(profile?.location || '')
  const [languageFilter, setLanguageFilter] = useState(profile?.language || '')

  // Do not show the user's own profile in the browse list.
  const otherProfiles = profiles.filter((listedProfile) => (
    listedProfile.id !== currentProfileId
  ))

  const locations = [...new Set(profiles.map((listedProfile) => listedProfile.location).filter(Boolean))]
  const languages = [...new Set(profiles.map((listedProfile) => listedProfile.language).filter(Boolean))]

  const filteredProfiles = otherProfiles.filter((listedProfile) => {
    const locationMatches = !locationFilter || listedProfile.location === locationFilter
    const languageMatches = !languageFilter || listedProfile.language === languageFilter
    return locationMatches && languageMatches
  })

  return (
    <section aria-labelledby="browse-title">
      <h1 id="browse-title">Browse developer profiles</h1>
      <p>Developers who are branching out.</p>

      {isLoading ? (
        <p role="status">Loading profiles...</p>
      ) : error ? (
        <p className="form-error" role="alert">{error}</p>
      ) : otherProfiles.length === 0 ? (
        <div className="empty-state">
          <p>No other profiles yet.</p>
          <button className="secondary-button" type="button" onClick={onCreateProfile}>Create a profile</button>
        </div>
      ) : (
        <>
          {interactionNotice && <p className="form-message form-status" role="status">{interactionNotice}</p>}
          {interactionError && <p className="form-error" role="alert">{interactionError}</p>}

          <div className="profile-filters">
            <label htmlFor="location-filter">
              Location
              <select
                id="location-filter"
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
              >
                <option value="">Any location</option>
                {locations.map((location) => (
                  <option value={location} key={location}>{location}</option>
                ))}
              </select>
            </label>

            <label htmlFor="language-filter">
              Language
              <select
                id="language-filter"
                value={languageFilter}
                onChange={(event) => setLanguageFilter(event.target.value)}
              >
                <option value="">Any language</option>
                {languages.map((language) => (
                  <option value={language} key={language}>{language}</option>
                ))}
              </select>
            </label>

            {(locationFilter || languageFilter) && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setLocationFilter('')
                  setLanguageFilter('')
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredProfiles.length === 0 ? (
            <p>No profiles match these filters.</p>
          ) : (
            <div className="profile-list">
              {filteredProfiles.map((listedProfile) => {
                const hasStarred = starredProfileIds.includes(listedProfile.id)
                const isMatched = matchedProfileIds.includes(listedProfile.id)
                const isSendingStar = submittingStarFor === listedProfile.id
                const isRevealing = revealingContactFor === listedProfile.id
                const revealedEmail = revealedContactEmails[listedProfile.id]

                return (
                  <article className="profile-card" key={listedProfile.id}>
                    <h2>{listedProfile.name}</h2>
                    <p>{listedProfile.location}</p>
                    <p>Favourite language: {listedProfile.language}</p>
                    {listedProfile.bio && <p>{listedProfile.bio}</p>}

                    {isMatched && revealedEmail && (
                      <p>Email: {revealedEmail}</p>
                    )}

                    {isMatched && !revealedEmail && (
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => onRevealContact(listedProfile)}
                        disabled={isRevealing}
                      >
                        {isRevealing ? 'Revealing...' : 'Reveal contact'}
                      </button>
                    )}

                    <button
                      className="star-button"
                      type="button"
                      disabled={hasStarred || isMatched || isSendingStar}
                      onClick={() => (
                        currentProfileId
                          ? onStarProfile(listedProfile)
                          : onCreateProfile()
                      )}
                    >
                      {isMatched
                        ? 'Matched'
                        : hasStarred
                          ? 'Starred'
                          : isSendingStar
                            ? 'Sending Star...'
                            : currentProfileId
                              ? '☆ Star'
                              : 'Create profile to Star'}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default BrowseProfiles

// MyProfile shows the saved profile, sent Stars, matches, and matched contact actions.
function MyProfile({
  profile,
  profiles,
  starredProfileIds,
  matches,
  isLoadingMatches,
  matchesError,
  revealedContactEmails,
  revealingContactFor,
  contactError,
  onRevealContact,
  onCreateProfile,
}) {
  const starredProfiles = profile
    ? starredProfileIds
      .map((profileId) => profiles.find((listedProfile) => listedProfile.id === profileId))
      .filter(Boolean)
    : []

  const matchedProfiles = profile
    ? matches
      .map((match) => {
        const otherUserId = match.userA === profile.id ? match.userB : match.userA
        return profiles.find((listedProfile) => listedProfile.id === otherUserId)
      })
      .filter(Boolean)
    : []

  const matchedProfileIds = new Set(matchedProfiles.map((matchedProfile) => matchedProfile.id))

  return (
    <section aria-labelledby="account-title">
      <h2 id="account-title">My Profile</h2>

      {profile ? (
        <article className="account-card">
          <h3>{profile.name}</h3>
          <p>{profile.location}</p>
          <p>Favourite language: {profile.language}</p>
          {profile.bio && <p>{profile.bio}</p>}

          <section className="account-section" aria-labelledby="stars-title">
            <h3 id="stars-title">Stars sent</h3>

            {isLoadingMatches ? (
              <p>Loading Stars...</p>
            ) : matchesError ? (
              <p className="form-error" role="alert">{matchesError}</p>
            ) : starredProfiles.length ? (
              <ul className="match-list">
                {starredProfiles.map((starredProfile) => (
                  <li key={starredProfile.id}>
                    <strong>{starredProfile.name}</strong>
                    <span>{starredProfile.location} · {starredProfile.language}</span>
                    <span className="status-pill">
                      {matchedProfileIds.has(starredProfile.id) ? 'Matched' : 'Starred'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>You haven't sent any Stars yet.</p>
            )}
          </section>

          <section className="account-section" aria-labelledby="matches-title">
            <h3 id="matches-title">Matches</h3>

            {isLoadingMatches ? (
              <p>Loading matches...</p>
            ) : matchesError ? (
              <p className="form-error" role="alert">{matchesError}</p>
            ) : matchedProfiles.length ? (
              <ul className="match-list">
                {matchedProfiles.map((matchedProfile) => (
                  <li key={matchedProfile.id}>
                    <strong>{matchedProfile.name}</strong>
                    <span>{matchedProfile.location} · {matchedProfile.language}</span>

                    {revealedContactEmails[matchedProfile.id] ? (
                      <a href={`mailto:${revealedContactEmails[matchedProfile.id]}`}>
                        {revealedContactEmails[matchedProfile.id]}
                      </a>
                    ) : (
                      <button
                        className="secondary-button"
                        type="button"
                        disabled={revealingContactFor === matchedProfile.id}
                        onClick={() => onRevealContact(matchedProfile)}
                      >
                        {revealingContactFor === matchedProfile.id ? 'Revealing...' : 'Reveal email'}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No matches yet. Star someone and see if they Star you back.</p>
            )}

            {contactError && <p className="form-error" role="alert">{contactError}</p>}
          </section>
        </article>
      ) : (
        <div>
          <p>You haven't created a profile yet.</p>
          <button className="secondary-button" type="button" onClick={onCreateProfile}>Create a profile</button>
        </div>
      )}
    </section>
  )
}

export default MyProfile

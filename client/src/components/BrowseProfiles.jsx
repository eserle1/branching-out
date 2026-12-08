// This component receives public profile data from App and displays it as cards.
function BrowseProfiles({ profiles, isLoading, error, onCreateProfile }) {
  return (
    <section aria-labelledby="browse-title">
      <h1 id="browse-title">Browse developer profiles</h1>

      {isLoading && <p role="status">Loading profiles...</p>}

      {!isLoading && error && <p role="alert">{error}</p>}

      {!isLoading && !error && profiles.length === 0 && (
        <div className="empty-state">
          <p>No profiles have been created yet.</p>
          <button type="button" onClick={onCreateProfile}>Create a profile</button>
        </div>
      )}

      {!isLoading && !error && profiles.length > 0 && (
        <div className="profile-list">
          {profiles.map((listedProfile) => (
            <article className="profile-card" key={listedProfile.id}>
              <h2>{listedProfile.name}</h2>
              <p>{listedProfile.location}</p>
              <p>Favourite language: {listedProfile.language}</p>
              {listedProfile.bio && <p>{listedProfile.bio}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default BrowseProfiles

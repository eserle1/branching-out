// HomePage displays the README-style welcome view for the application.
function HomePage({ profileCount, onBrowseProfiles }) {
  return (
    <section className="readme-section" aria-labelledby="readme-title">
      <div className="readme-meta">
        <span>README.md</span>
        <span className="readme-status">Getting started</span>
      </div>

      <h2 id="readme-title">Welcome to branching_out</h2>
      <p className="readme-copy">
        Where developers find their perfect merge. Meet people who speak your
        language, share your interests and understand why you spend Friday nights
        debugging.
      </p>

      <div className="readme-footer">
        <span>{profileCount} public profile repos</span>
        <span>One main branch. Unlimited possibilities.</span>
      </div>

      <button className="readme-link" type="button" onClick={onBrowseProfiles}>
        Browse the repos
      </button>
    </section>
  )
}

export default HomePage

// This component displays the profile form and delegates value changes and submission to App.
function CreateProfile({
  form,
  profile,
  onChange,
  onSubmit,
  onEditProfile,
  message,
  error,
  isSubmitting,
}) {
  const isEditing = Boolean(profile?.id)

  return (
    <section aria-labelledby="profile-form-title">
      <header className="brand-header">
        <p className="brand-name">branching_out</p>
        <p className="tagline">Find your perfect merge.</p>
      </header>

      <h1 id="profile-form-title">
        {isEditing ? 'Edit your developer profile' : 'Create your developer profile'}
      </h1>

      {profile?.id && (
        <button type="button" onClick={onEditProfile}>
          Edit profile
        </button>
      )}

      <form className="profile-form" onSubmit={onSubmit}>
        <label htmlFor="name">
          Name
          <input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={onChange}
            required
          />
        </label>

        <label htmlFor="email">
          Email
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={onChange}
            required
          />
        </label>

        <label htmlFor="location">
          Location
          <input
            id="location"
            name="location"
            type="text"
            value={form.location}
            onChange={onChange}
            required
          />
        </label>

        <label htmlFor="language">
          Favourite programming language
          <input
            id="language"
            name="language"
            type="text"
            value={form.language}
            onChange={onChange}
            placeholder="For example, JavaScript"
            required
          />
        </label>

        <label htmlFor="bio">
          Short bio
          <textarea
            id="bio"
            name="bio"
            value={form.bio}
            onChange={onChange}
            rows="4"
            maxLength="240"
          />
        </label>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? (isEditing ? 'Saving profile...' : 'Creating profile...')
            : (isEditing ? 'Save changes' : 'Create profile')}
        </button>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  )
}

export default CreateProfile

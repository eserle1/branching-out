// This component displays the profile form and delegates value changes and submission to App.
function CreateProfile({
  form,
  onChange,
  onSubmit,
  message,
  error,
  isSubmitting,
}) {
  return (
    <section aria-labelledby="profile-form-title">
      <h1 id="profile-form-title">Create your developer profile</h1>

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

        <button className="submit-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating profile...' : 'Create profile'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      {message && <p className="form-message form-status" role="status">{message}</p>}
    </section>
  )
}

export default CreateProfile

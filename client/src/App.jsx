import { useState } from 'react'
import './App.css'
import CreateProfile from './components/CreateProfile.jsx'

function App() {
  // Each key matches the name attribute of one form input.
  const [form, setForm] = useState({
    name: '',
    email: '',
    location: '',
    language: '',
    bio: '',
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

  // Submit serialises the form and sends it to the Express POST route.
  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setMessage('')
    setError('')

    try {
      const response = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const savedProfile = await response.json()

      if (!response.ok) {
        throw new Error(savedProfile.error || 'Could not create profile.')
      }

      setMessage(`Profile created for ${savedProfile.name}.`)
      setForm({
        name: '',
        email: '',
        location: '',
        language: '',
        bio: '',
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
        onChange={handleChange}
        onSubmit={handleSubmit}
        message={message}
        error={error}
        isSubmitting={isSubmitting}
      />
    </main>
  )
}

export default App

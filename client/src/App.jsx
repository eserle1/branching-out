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

  // A basic confirmation for this stage; later this will be replaced by an API request.
  const [message, setMessage] = useState('')

  // Controlled inputs call this handler whenever the user types or changes a value.
  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }))
  }

  // Prevent the browser from refreshing the page and show the submitted data locally.
  function handleSubmit(event) {
    event.preventDefault()
    setMessage(`Profile created for ${form.name}.`)
  }

  return (
    <main>
      <CreateProfile
        form={form}
        onChange={handleChange}
        onSubmit={handleSubmit}
        message={message}
      />
    </main>
  )
}

export default App

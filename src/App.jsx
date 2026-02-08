import { useState } from 'react'
import reactLogo from './assets/react.svg'
import Hero from './hero'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
     <Hero />
    </>
  )
}

export default App
